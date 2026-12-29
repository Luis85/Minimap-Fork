/**
 * Liest die Checkdefinitionen einer Umgebung über den Port der Dateien (checks/01) und übersetzt sie in Workflows
 * (checks/04, ADR 0067). Hier läuft nichts: Das tut die Workflow Runtime.
 */
export { createMeasurements, type Measurements } from './measurements'
import { childEntry, ROOT_ENTRY, type AbsolutePath, type EntryPath } from '../../shared/brands'
import { readChecks, scriptsNamed } from '../../shared/checks/definitions'
import { CHECK_FOLDER, type CheckProblem, type Checks } from '../../shared/checks/model'
import { checkWorkflows, type CheckWorkflow } from '../../shared/checks/workflows'
import type { EnvironmentFiles, Refused } from '../ports/environment-files'

type Files = Pick<EnvironmentFiles, 'list' | 'readText' | 'kind' | 'hash'>
/** Je Skript der SHA-256 seines Texts, so wie ihn der Skriptschritt vor dem Start wieder rechnet. */
type Scripts = ReadonlyMap<string, string>
const MAX_BYTES = 64 * 1024

const entryOf = (path: string): EntryPath | undefined => childEntry(ROOT_ENTRY, ...path.split('/'))

async function readAll(files: Files, environment: AbsolutePath): Promise<(Checks & { scripts: Scripts }) | Refused> {
  const folder = entryOf(CHECK_FOLDER)
  const listed = folder ? await files.list(environment, folder) : []
  if ('reason' in listed) return listed.reason === 'missing' ? { checks: [], problems: [], scripts: new Map() } : listed
  const names = listed.filter(({ name }) => /\.ya?ml$/i.test(name)).map(({ name }) => name)
  const problems: CheckProblem[] = []
  const texts: { file: string; text: string }[] = []
  await Promise.all(
    names.toSorted().map(async (file) => {
      const entry = entryOf(`${CHECK_FOLDER}/${file}`)
      const read = entry && (await files.readText(environment, entry, { maxBytes: MAX_BYTES }))
      if (read && 'text' in read) texts.push({ file, text: read.text })
      else problems.push({ file, reason: 'unreadable' })
    })
  )
  texts.sort((a, b) => a.file.localeCompare(b.file, 'en'))
  const scripts = new Map<string, string>()
  await Promise.all(
    scriptsNamed(texts).map(async (path) => {
      const entry = entryOf(path)
      // Einem Verweis folgt auch der Skriptschritt nicht.
      if (!entry || (await files.kind(environment, entry, { follow: false })) !== 'file') return
      const read = await files.readText(environment, entry)
      if ('text' in read) scripts.set(path, files.hash.sha256OfText(read.text))
    })
  )
  const read = readChecks(texts, scripts)
  return { checks: read.checks, problems: [...problems, ...read.problems], scripts }
}

/** Ohne Ordner gibt es keine Checks; ein Ordner, der sich nicht lesen lässt, ist ein Grund. */
export async function readProjectChecks(
  files: Files,
  environment: AbsolutePath
): Promise<{ checks: CheckWorkflow[]; problems: CheckProblem[] } | Refused> {
  const read = await readAll(files, environment)
  if ('reason' in read) return read
  return { checks: checkWorkflows(read.checks, read.scripts, files.hash.sha256OfText), problems: read.problems }
}
