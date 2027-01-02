/**
 * Checkdefinitionen schreiben (checks/09): nur `<name>.yaml` unter `.minimap/checks/` oder bei einem Pull Request (checks/20), nur was gilt und nur über den Stand,
 * den der Aufrufer gelesen hat. Einem Verweis folgt hier nichts; ein anderes Ziel bekäme sonst den Text. Freigegeben ist
 * damit nichts: Neuer Inhalt ist eine neue Fassung.
 */
import { childEntry, ROOT_ENTRY, type AbsolutePath, type EntryPath } from '../../shared/brands'
import { checkFileOf, checkFolderOf, MAX_CHECK_BYTES, type CheckProblem } from '../../shared/checks/model'
import type { FileReason } from '../../shared/file-problem'
import type { EnvironmentFiles } from '../ports/environment-files'
import { readProjectChecks } from './definitions'

type Files = Pick<
  EnvironmentFiles,
  'list' | 'readText' | 'kind' | 'hash' | 'update' | 'createExclusive' | 'makeFolder' | 'remove'
>
interface Named {
  environment: AbsolutePath
  name: string
  /** Der Check gehört zu diesem Pull Request, dessen Branch in `environment` liegt. */
  pull?: string | undefined
}
export interface WriteFailed {
  reason: 'write-failed'
  file: { reason: FileReason; entry: string }
}
type NotSaved = { reason: 'exists' | 'changed' | 'unavailable' } | InvalidCheck | WriteFailed
type NotRemoved = { reason: 'not-found' | 'changed' | 'referenced' | 'unavailable' } | WriteFailed
export interface InvalidCheck {
  reason: 'invalid'
  problem: CheckProblem
}

const isMissing = (kind: unknown) => typeof kind === 'object' && (kind as { reason?: string }).reason === 'missing'
/** Jeder Ordner auf dem Weg, von oben. */
const foldersTo = (folder: string) => folder.split('/').map((_, index, all) => all.slice(0, index + 1).join('/'))

export function checkFiles(files: Files) {
  const entryOf = (path: string) => childEntry(ROOT_ENTRY, ...path.split('/'))
  const kindOf = async (environment: AbsolutePath, path: string) => {
    const entry = entryOf(path)
    return entry ? files.kind(environment, entry, { follow: false }) : undefined
  }
  const failed = (reason: FileReason, entry: string): WriteFailed => ({
    reason: 'write-failed',
    file: { reason, entry }
  })

  /** Der Eintrag der Datei und ob es sie gibt; ein Verweis oder Ordner an einer Stelle des Wegs ist ein Grund. */
  async function place({
    environment,
    name,
    pull
  }: Named): Promise<{ entry: EntryPath; there: boolean } | WriteFailed> {
    const path = `${checkFolderOf(pull)}/${checkFileOf(name)}`
    const entry = entryOf(path)
    if (!entry) return failed('outside', path)
    for (const folder of foldersTo(checkFolderOf(pull))) {
      const kind = await kindOf(environment, folder)
      if (isMissing(kind)) return { entry, there: false }
      if (kind !== 'folder') return failed('not-a-file', folder)
    }
    const kind = await kindOf(environment, path)
    if (isMissing(kind)) return { entry, there: false }
    return kind === 'file' ? { entry, there: true } : failed('not-a-file', path)
  }

  /** Der Text samt Stand, auch wenn die Definition nicht gilt; `problems` sagt dann, warum. */
  async function source(named: Named) {
    const { environment, name, pull } = named
    const at = await place(named)
    if ('reason' in at) return { reason: 'unavailable' as const }
    if (!at.there) return { reason: 'not-found' as const }
    const [read, all] = await Promise.all([
      files.readText(environment, at.entry, { maxBytes: MAX_CHECK_BYTES }),
      readProjectChecks(files, environment, { pull })
    ])
    if ('reason' in read)
      return { reason: read.reason === 'missing' ? ('not-found' as const) : ('unavailable' as const) }
    const file = checkFileOf(name)
    const problems = 'reason' in all ? [] : all.problems.filter((one) => one.file === file && one.pull === pull)
    return { value: { file: `${checkFolderOf(pull)}/${file}`, text: read.text, revision: read.version, problems } }
  }

  /** `revision`: der gelesene Stand; `null` legt neu an. `anyGroup`: Der Branch muss die genannte Gruppe nicht kennen. */
  async function save(
    named: Named,
    text: string,
    revision: string | null,
    { anyGroup = false } = {}
  ): Promise<{ value: { file: string; revision: string } } | NotSaved> {
    const at = await place(named)
    if ('reason' in at) return at
    if (revision === null && at.there) return { reason: 'exists' }
    if (revision !== null && !at.there) return { reason: 'changed' }
    const { environment, pull } = named
    const file = checkFileOf(named.name)
    const draft = { file, text, ...(pull !== undefined && { pull }) }
    const read = await readProjectChecks(files, environment, { pull, draft })
    if ('reason' in read) return { reason: 'unavailable' }
    const counts = ({ reason }: CheckProblem) => !(anyGroup && reason === 'group')
    const problem = read.problems.find((one) => one.file === file && one.pull === pull && counts(one))
    if (problem) return { reason: 'invalid', problem }
    const path = `${checkFolderOf(pull)}/${file}`
    const done = await write(named, at.entry, text, revision)
    if (!('reason' in done)) return { value: { file: path, revision: done.version } }
    return done.reason === 'changed' || done.reason === 'exists' ? { reason: done.reason } : failed(done.reason, path)
  }

  async function write({ environment, pull }: Named, entry: EntryPath, text: string, revision: string | null) {
    if (revision !== null) {
      const done = await files.update(environment, entry, () => text, { expect: { version: revision } })
      return 'reason' in done && done.reason === 'missing' ? { reason: 'changed' as const } : done
    }
    const folder = entryOf(checkFolderOf(pull))
    const made = folder && (await files.makeFolder(environment, folder, { parents: true }))
    if (typeof made === 'object') return made
    return files.createExclusive(environment, entry, text)
  }

  async function remove(named: Named, revision: string): Promise<{ value: { file: string } } | NotRemoved> {
    const at = await place(named)
    if ('reason' in at) return at
    if (!at.there) return { reason: 'not-found' }
    const read = await readProjectChecks(files, named.environment, { pull: named.pull })
    if ('reason' in read) return { reason: 'unavailable' }
    if (read.checks.some(({ check }) => 'checks' in check && check.checks.includes(named.name)))
      return { reason: 'referenced' }
    const path = `${checkFolderOf(named.pull)}/${checkFileOf(named.name)}`
    const done = await files.remove(named.environment, at.entry, { expect: { version: revision } })
    if (done === 'removed') return { value: { file: path } }
    if (done.reason === 'missing') return { reason: 'not-found' }
    return done.reason === 'changed' ? { reason: 'changed' } : failed(done.reason, path)
  }
  return { source, save, remove }
}
