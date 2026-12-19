/**
 * Die Ereignisse der Verwaltung der Worktrees (architecture/127): aus der Liste der Worktrees, die der Wächter des
 * Kerns (`main/git/worktree-watch.ts`) je Umgebung meldet, also auch für Worktrees, die nicht die App anlegte oder
 * entfernte. Mit `coreEvent`, weil `environment` eine Marke braucht.
 */
import * as v from 'valibot'
import { coreEvent, environment } from '../../contract/events/define'
import { isSafeRefName } from '../../git/ref-name'

/**
 * Ein Branch, wie `git check-ref-format --branch` ihn annähme (`isSafeRefName`), höchstens 255 Zeichen; `''`:
 * losgelöster HEAD. Dieselbe Form wie `branchName` der Erweiterung Git (architecture/131).
 */
export const worktreeBranch = v.pipe(
  v.string(),
  v.maxLength(255),
  v.regex(/^[^\s~^:?*[\\]*$/),
  v.check((name) => name === '' || isSafeRefName(name)),
  v.brand('BranchName')
)

/** Der Ordner des Worktrees, wie `git worktree list` ihn nennt; ein absoluter Pfad wie die Umgebung. */
const worktree = environment

export const worktreeEvents = [
  coreEvent(
    'worktrees.added',
    'A linked worktree appeared in the worktree list of an environment, created by the app or anyone else.',
    { environment, worktree, branch: worktreeBranch }
  ),
  coreEvent('worktrees.removed', 'A linked worktree is gone from the worktree list of an environment.', {
    environment,
    worktree,
    branch: worktreeBranch
  })
] as const
