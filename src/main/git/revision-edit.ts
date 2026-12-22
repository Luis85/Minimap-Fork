import type { RevisionEdit } from '../../shared/git/revision-edit'
import { workingStateOf } from '../../shared/git/working-changes'
import type { GitCli } from '../ports/git-cli'
import type { PanelRun } from './panel-run'
import { messages } from '../../shared/i18n/current'
import type { GitActionOutcome } from '../../shared/git/git-actions'
import { OPERATION_MARKERS, operationFrom } from '../../shared/git/checkout-status'

/** Beim Prozessstart müssen Branch, HEAD und der erwartete Zustand noch stimmen. */
export async function revisionCurrent(cli: Pick<GitCli, 'status'>, repo: string, edit: RevisionEdit): Promise<boolean> {
  const run = await cli.status(repo, 'removal')
  if ('reason' in run || run.exitCode !== 0) return false
  const empty = { stdout: '', exitCode: 0, stderr: '' }
  const state = workingStateOf(run.stdout, empty, empty)
  if (!state || state.head !== edit.head || state.branch !== edit.branch) return false
  switch (edit.operation) {
    case 'branch':
    case 'tag':
    case 'rename':
    case 'resume':
      return true
    case 'stash-files': {
      const files = new Set(
        state.changes.filter((file) => !file.from && file.change !== 'conflict').map((file) => file.path)
      )
      return edit.paths.every((path) => files.has(path))
    }
    case 'cherry-pick':
    case 'merge':
    case 'mixed':
    case 'rebase':
    case 'revert':
    case 'soft':
      return state.branch !== null && state.changes.length === 0
  }
}
function revisionGuard(run: PanelRun, edit: RevisionEdit, join: (...parts: string[]) => string) {
  return async () => {
    const present = new Set<string>()
    for (const { name } of OPERATION_MARKERS) {
      if (await run.files.kind(join(run.target.gitDir, name))) present.add(name)
    }
    const expected = edit.operation === 'resume' ? edit.process : null
    return (
      operationFrom(present) === expected &&
      (await revisionCurrent(run.cli, run.target.root, edit)) &&
      (await run.validate())
    )
  }
}
function description(edit: RevisionEdit) {
  const t = messages().gitActions.revision
  if (edit.operation === 'resume') return edit.process + ' · ' + t[edit.step]
  if (edit.operation === 'stash-files') return edit.paths.join('\n')
  if (edit.operation === 'rename') return edit.branch + ' → ' + edit.name
  return ('name' in edit ? edit.name + ' · ' : '') + edit.target
}
export async function runRevision(
  run: PanelRun,
  edit: RevisionEdit,
  join: (...parts: string[]) => string,
  execute: (validate: () => Promise<boolean>) => Promise<GitActionOutcome>
): Promise<GitActionOutcome> {
  const validate = revisionGuard(run, edit, join)
  if (!run.cli.guarded || !(await validate())) return { ok: false, reason: 'refused' }
  const words = messages().gitActions.revision
  const action = edit.operation === 'resume' ? words[edit.step] : words[edit.operation]
  const body = [run.target.root, edit.branch ?? 'HEAD', edit.head, description(edit), words.hints[edit.operation]].join(
    '\n'
  )
  if (!(await run.confirm({ title: action, action, body }))) return { ok: false, reason: 'cancelled' }
  if (!run.current() || !(await validate())) return { ok: false, reason: 'refused' }
  return execute(validate)
}
