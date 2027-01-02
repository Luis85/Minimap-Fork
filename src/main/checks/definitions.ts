/**
 * Liest die Checkdefinitionen einer Umgebung über den Port der Dateien (checks/01) und übersetzt sie in Workflows
 * (checks/04, ADR 0068). Hier läuft nichts: Das tut die Workflow Runtime.
 */
import { childEntry, ROOT_ENTRY, type AbsolutePath, type EntryPath } from '../../shared/brands'
import { filesNamed, readChecks, type CheckFile } from '../../shared/checks/definitions'
import { checkFolderOf, MAX_CHECK_BYTES, type CheckProblem, type Checks } from '../../shared/checks/model'
import { checkWorkflows, type CheckWorkflow } from '../../shared/checks/workflows'
import type { WorkflowSource } from '../ports/contributed-workflows'
import type { EnvironmentFiles, Refused } from '../ports/environment-files'
import type { GitWorkflow } from '../ports/git'

type Files = Pick<EnvironmentFiles, 'list' | 'readText' | 'kind' | 'hash'>
type CommittedFiles = Pick<GitWorkflow, 'namesAt' | 'textAt'>
type Sha256 = EnvironmentFiles['hash']['sha256OfText']
/** Je Skript der SHA-256 seines Texts, so wie ihn der Skriptschritt vor dem Start wieder rechnet. */
type Scripts = ReadonlyMap<string, string>
type ProjectChecks = Pick<Checks, 'remotes' | 'groups'> & { checks: CheckWorkflow[]; problems: CheckProblem[] }

/** Woher die Definitionen kommen: aus einem Ordner oder aus einem Commit. */
interface Source {
  names(folder: string): Promise<readonly string[] | Refused>
  definition(path: string): Promise<string | undefined>
  script(path: string): Promise<string | undefined>
}

const entryOf = (path: string): EntryPath | undefined => childEntry(ROOT_ENTRY, ...path.split('/'))

function inFolder(files: Files, environment: AbsolutePath): Source {
  async function text(path: string, options?: { maxBytes: number }) {
    const entry = entryOf(path)
    const read = entry && (await files.readText(environment, entry, options))
    return read && 'text' in read ? read.text : undefined
  }
  return {
    async names(path) {
      const folder = entryOf(path)
      const listed = folder ? await files.list(environment, folder) : []
      if ('reason' in listed) return listed.reason === 'missing' ? [] : listed
      return listed.map(({ name }) => name)
    },
    definition: (path) => text(path, { maxBytes: MAX_CHECK_BYTES }),
    async script(path) {
      const entry = entryOf(path)
      // Einem Verweis folgt auch der Skriptschritt nicht.
      if (!entry || (await files.kind(environment, entry, { follow: false })) !== 'file') return undefined
      return text(path)
    }
  }
}

/** Als stünde diese Datei schon so im Ordner; geprüft wird sie, bevor sie jemand schreibt. */
const withDraft = (source: Source, { file, text, pull }: CheckFile): Source => ({
  ...source,
  async names(folder) {
    const names = await source.names(folder)
    return 'reason' in names || folder !== checkFolderOf(pull) ? names : [...new Set([...names, file])]
  },
  definition: async (path) => (path === `${checkFolderOf(pull)}/${file}` ? text : source.definition(path))
})

function inCommit(git: CommittedFiles, environment: AbsolutePath, commit: string): Source {
  async function text(path: string) {
    const read = await git.textAt(environment, commit, path)
    return 'value' in read ? read.value : undefined
  }
  return {
    async names(folder) {
      const listed = await git.namesAt(environment, commit, folder)
      return 'value' in listed ? listed.value : { reason: 'failed' }
    },
    definition: async (path) => {
      const read = await text(path)
      return read !== undefined && read.length <= MAX_CHECK_BYTES ? read : undefined
    },
    script: text
  }
}

/** Die Dateien des Projekts und die des Pull Requests, dessen Branch hier liegt; `undefined` als Text: nicht lesbar. */
async function filesOf(source: Source, pull: string | undefined) {
  const found: { file: string; pull?: string; text: string | undefined }[] = []
  for (const from of pull === undefined ? [{}] : [{}, { pull }]) {
    const folder = checkFolderOf('pull' in from ? from.pull : undefined)
    const listed = await source.names(folder)
    if ('reason' in listed) return listed
    const names = listed.filter((name) => /\.ya?ml$/i.test(name)).toSorted()
    const read = async (file: string) => ({ file, ...from, text: await source.definition(`${folder}/${file}`) })
    found.push(...(await Promise.all(names.map(read))))
  }
  return found
}

/** Die Checks samt den Texten, aus denen sie entstanden. */
async function readWhole(source: Source, sha256: Sha256, pull?: string) {
  const files = await filesOf(source, pull)
  if ('reason' in files) return files
  const problems: CheckProblem[] = []
  const texts: CheckFile[] = []
  for (const { text, ...file } of files) {
    if (text === undefined) problems.push({ ...file, reason: 'unreadable' })
    else texts.push({ ...file, text })
  }
  texts.sort((a, b) => a.file.localeCompare(b.file, 'en'))
  const scripts = new Map<string, string>()
  const scriptTexts = new Map<string, string>()
  await Promise.all(
    filesNamed(texts).map(async (path) => {
      const text = await source.script(path)
      if (text === undefined) return
      scripts.set(path, sha256(text))
      scriptTexts.set(path, text)
    })
  )
  const read = readChecks(texts, scripts)
  return { ...translated(read, scripts, problems, sha256), texts, scriptTexts }
}

async function readFrom(source: Source, sha256: Sha256, pull?: string): Promise<ProjectChecks | Refused> {
  const read = await readWhole(source, sha256, pull)
  if ('reason' in read) return read
  const { checks, remotes, groups, problems } = read
  return { checks, remotes, groups, problems }
}

function translated(read: Checks, scripts: Scripts, unread: CheckProblem[], sha256: Sha256): ProjectChecks {
  return {
    checks: checkWorkflows(read.checks, scripts, sha256),
    remotes: read.remotes,
    groups: read.groups,
    problems: [...unread, ...read.problems]
  }
}

/** `pull`: auch die Checks dieses Pull Requests (checks/20). Ohne Ordner gibt es keine Checks; ein Ordner, der sich nicht lesen lässt, ist ein Grund. */
export function readProjectChecks(
  files: Files,
  environment: AbsolutePath,
  { pull, draft }: { pull?: string | undefined; draft?: CheckFile } = {}
): Promise<ProjectChecks | Refused> {
  const folder = inFolder(files, environment)
  return readFrom(draft ? withDraft(folder, draft) : folder, files.hash.sha256OfText, pull)
}

/** Die Checks, wie sie in diesem Commit stehen, ohne ihn auszuchecken; ein Grund, wenn Git ihn hier nicht kennt. */
export const readCommittedChecks = (
  { git, sha256 }: { git: CommittedFiles; sha256: Sha256 },
  environment: AbsolutePath,
  commit: string,
  pull?: string
): Promise<ProjectChecks | Refused> => readFrom(inCommit(git, environment, commit), sha256, pull)

/**
 * Definition und Skript hinter genau dieser Fassung (checks/11); `undefined`, wenn der Ordner sie nicht mehr so enthält. Die
 * Checks einer Gruppe haben eigene Fassungen.
 */
export async function checkSources(
  files: Files,
  environment: AbsolutePath,
  { id, version }: { id: string; version: string },
  pull?: string
): Promise<WorkflowSource[] | undefined> {
  const read = await readWhole(inFolder(files, environment), files.hash.sha256OfText, pull)
  if ('reason' in read) return undefined
  const found = read.checks.find(({ definition }) => definition.id === id && definition.version === version)
  if (!found) return undefined
  const { check } = found
  const file = read.texts.find((one) => one.pull === check.pull && one.file.replace(/\.ya?ml$/i, '') === check.name)
  const script = 'run' in check ? read.scriptTexts.get(check.run) : undefined
  return [
    ...(file ? [{ path: `${checkFolderOf(check.pull)}/${file.file}`, text: file.text }] : []),
    ...('run' in check && script !== undefined ? [{ path: check.run, text: script }] : [])
  ]
}
