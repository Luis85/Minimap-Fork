/**
 * Der Mensch ändert am Handy die eigenen Checks eines Pull Requests (checks/21): Die Datei entsteht aus seinem Formular im
 * Ordner des Branches und kommt gleich mit einem eigenen Commit hinein. Er darf auch eine Pflicht lockern (V12); darum fragt
 * hier nichts danach.
 */
import type { AbsolutePath } from '../../../../shared/brands'
import type { ImplOf } from '../../../../shared/capabilities'
import { checkNameOf, editedCheck } from '../../../../shared/checks/edit'
import { checkFolderOf } from '../../../../shared/checks/model'
import { messages } from '../../../../shared/i18n/current'
import type { CheckFields, PullCheckChange, PullCheckRefusal } from '../../../../shared/pr-checks'
import { checkFiles, readProjectChecks, type PullReading } from '../../../checks'
import type { EnvironmentFiles } from '../../../ports/environment-files'
import type { GitWorkflow } from '../../../ports/git'

interface Parts {
  files: EnvironmentFiles
  git: Pick<GitWorkflow, 'committable' | 'publishFile'>
  pulls: Pick<PullReading, 'named'>
  foldersOf: (at: { environment: AbsolutePath }) => readonly AbsolutePath[]
}
type Refused = { reason: PullCheckRefusal }
type Changed = { value: { file: string } } | Refused

const REFUSALS: Readonly<Record<string, PullCheckRefusal>> = {
  ...{ 'not-found': 'gone', changed: 'changed', invalid: 'invalid', referenced: 'referenced', exists: 'changed' }
}
const refused = (reason: string): Refused => ({ reason: REFUSALS[reason] ?? 'failed' })

export function pullCheckChange({ files, git, pulls, foldersOf }: Parts): ImplOf<'project-checks', 'main'>['change'] {
  const writer = checkFiles(files)

  async function placeOf(environment: AbsolutePath, pull: string) {
    for (const folder of foldersOf({ environment })) {
      const found = await pulls.named(files, folder, pull)
      if (found) return { folder, open: found.open }
    }
    return undefined
  }

  async function add(folder: AbsolutePath, pull: string, fields: CheckFields): Promise<Changed> {
    const read = await readProjectChecks(files, folder, { pull })
    if ('reason' in read) return refused(read.reason)
    const known = [...read.checks.map(({ check }) => check), ...read.remotes]
    // Zwei mit demselben Titel ließen sich nicht unterscheiden.
    if (known.some(({ title }) => title === fields.title)) return { reason: 'exists' }
    const broken = read.problems.map(({ file }) => file.replace(/\.ya?ml$/i, ''))
    const name = checkNameOf(fields.title, new Set([...known.map((one) => one.name), ...broken]))
    const saved = await writer.save({ environment: folder, name, pull }, editedCheck(undefined, fields) ?? '', null)
    return 'reason' in saved ? refused(saved.reason) : saved
  }

  async function edit(
    folder: AbsolutePath,
    pull: string,
    { name, revision, fields }: Extract<PullCheckChange, { kind: 'edit' }>
  ): Promise<Changed> {
    const named = { environment: folder, name, pull }
    const now = await writer.source(named)
    if ('reason' in now) return refused(now.reason)
    if (now.value.revision !== revision) return { reason: 'changed' }
    const text = editedCheck(now.value.text, fields)
    if (text === undefined) return { reason: 'invalid' }
    const saved = await writer.save(named, text, revision)
    return 'reason' in saved ? refused(saved.reason) : saved
  }

  async function carryOut(folder: AbsolutePath, pull: string, change: PullCheckChange): Promise<Changed> {
    if (change.kind === 'add') return add(folder, pull, change.fields)
    if (change.kind === 'edit') return edit(folder, pull, change)
    const removed = await writer.remove({ environment: folder, name: change.name, pull }, change.revision)
    return 'reason' in removed ? refused(removed.reason) : removed
  }

  return async ({ environment, pull, change }) => {
    const place = await placeOf(environment, pull)
    if (!place) return { reason: 'no-branch' }
    if (!place.open) return { reason: 'pull-closed' }
    const { folder } = place
    // Vor dem Schreiben: Eine Datei ohne Weg in einen Commit bliebe sonst liegen.
    if (!(await git.committable(folder))) return { reason: 'terminal' }
    const done = await carryOut(folder, pull, change)
    if ('reason' in done) return done
    const { file } = done.value
    const message = messages().checks.commits[change.kind](file.split('/').at(-1)!.replace('.yaml', ''))
    const result = await git.publishFile(folder, { path: file, message, within: checkFolderOf(pull) })
    return result === 'failed' ? { reason: 'uncommitted' } : { value: { pushed: result === 'pushed' } }
  }
}
