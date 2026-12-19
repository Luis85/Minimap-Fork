/**
 * Die Ereignisse der Erweiterung Git (architecture/131, Plan E3): aus ihren Wächtern, also auch, was Agenten,
 * Terminals und andere Programme tun. Je Arbeitskopie (`checkout`): der Hauptordner der Umgebung oder ein verknüpfter
 * Worktree. Die Nutzlast trägt Kennungen und Wörter, keine Zahl, keinen Pfad außerhalb der Umgebung und kein Feld
 * `run`: Die Wächter wissen nicht, wer schrieb.
 */
import * as v from 'valibot'
import { coreEvent, environment } from '../../contract/events/define'
import { CHECKOUT_STATES, UPSTREAM_STATES } from '../../git/checkout-facts'
import { isSafeRefName } from '../../git/ref-name'

/**
 * Ein Branch, wie `git check-ref-format --branch` ihn annähme (`isSafeRefName`, auch Steuerzeichen; der Ausdruck ohne
 * Flags steht so im JSON Schema des Manifests), höchstens 255 Zeichen; `''`: losgelöster HEAD.
 */
export const branchName = v.pipe(
  v.string(),
  v.maxLength(255),
  v.regex(/^[^\s~^:?*[\\]*$/),
  v.check((name) => name === '' || isSafeRefName(name)),
  v.brand('BranchName')
)

/** Ein voller Commit-Hash: 40 (SHA-1) oder 64 (SHA-256) Hex-Zeichen. */
export const commitHash = v.pipe(v.string(), v.regex(/^[0-9a-f]{40}(?:[0-9a-f]{24})?$/), v.brand('CommitHash'))

/** Die Arbeitskopie: `''` der Hauptordner, sonst der Name des Worktrees unter `.git/worktrees/`, kein Pfad. */
export const checkoutId = v.pipe(
  v.string(),
  v.maxLength(255),
  v.regex(/^[^/\\]*$/),
  v.check((id) => [...id].every((char) => char >= ' ' && char !== '\u007f')),
  v.brand('CheckoutId')
)

const where = { environment, checkout: checkoutId }

export const gitEvents = [
  coreEvent(
    'git.branch-changed',
    'A working copy now has a different branch checked out; an empty name means a detached HEAD.',
    { ...where, from: branchName, to: branchName }
  ),
  coreEvent(
    'git.head-moved',
    'The commit of HEAD moved while the working copy stayed on its branch: commit, reset, merge, rebase or pull.',
    { ...where, from: commitHash, to: commitHash, branch: branchName }
  ),
  coreEvent(
    'git.status-changed',
    'A working copy changed between clean, changes, conflict and a running merge or rebase.',
    { ...where, state: v.picklist(CHECKOUT_STATES) }
  ),
  coreEvent(
    'git.upstream-changed',
    'The branch of a working copy is now in sync, ahead, behind or diverged against its upstream, or has none.',
    { ...where, state: v.picklist(UPSTREAM_STATES) }
  )
]
