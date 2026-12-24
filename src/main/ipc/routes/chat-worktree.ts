/**
 * Ein neuer Worktree für einen nativen Chat: für den Dialog (`newSession.provision`) mit der Vorschau, die der Nutzer
 * sah, und für einen Start vom Handy (remote-control/10) mit den Namen, die jetzt frei sind. Befehle der Vorbereitung
 * laufen nur mit einer Zustimmung, die es schon gibt; vom Handy lässt sich keine erteilen.
 */
import type { AbsolutePath } from '../../../shared/brands'
import type { ChatWorktreeRequest } from '../../../shared/contract/new-session'
import { messages } from '../../../shared/i18n/current'
import type { WorktreeForm } from '../../../shared/new-session'
import type { WindowConnection } from '../../ports/connection'
import type { GitWorktrees, PrepareAgain, WorktreeActivity } from '../../ports/git-worktrees'
import { provisionChatWorktree, type NewSessionDependencies } from '../../sessions'

interface ChatWorktreeParts extends NewSessionDependencies {
  chatAllowed?: (root: string, folder: string, providerId: string) => boolean
  worktrees: NewSessionDependencies['worktrees'] & {
    form(
      environmentPath: string,
      subject: { ticket?: string | undefined; feature?: string | undefined }
    ): Promise<WorktreeForm>
  }
}

interface Provision {
  worktree: ChatWorktreeRequest['worktree']
  /** Das Fenster, dem der Start gehört. */
  page: WindowConnection
  signal: AbortSignal
  permitted: (path: string) => boolean
}

const invalid = (message: string) => ({ ok: false as const, failure: { kind: 'invalid-input' as const, message } })

/** Legt den gezeigten Worktree an und bereitet ihn vor, solange Basis und Erlaubnis noch gelten. */
export async function provisionShown(
  parts: ChatWorktreeParts,
  root: AbsolutePath,
  { worktree, page, signal, permitted }: Provision
) {
  if (!permitted(worktree.expected.path)) return invalid(messages().failures.common.executionDenied)
  const form = await parts.worktrees.form(root, { ticket: worktree.ticket, feature: worktree.feature })
  if (!form.bases.includes(worktree.base) || !permitted(worktree.expected.path) || signal.aborted) {
    const { worktreeFailed, worktreeReasons } = messages().failures.newSession
    return invalid(worktreeFailed(worktreeReasons.unavailable))
  }
  return provisionChatWorktree(parts, root, worktree, page, signal, permitted)
}

/** `setup`: Die Befehle der Vorbereitung brauchen eine Zustimmung. `branch`: der Worktree, der dabei entstand und bleibt. */
type NewChatWorktree = { path: string; branch: string } | { reason: 'setup' | 'worktree'; branch?: string }

/** Neue Worktrees für Starts ohne Dialog; gebunden an ein Fenster des Projekts, das der Aufrufer nennt. */
export interface ChatWorktrees {
  available(root: AbsolutePath): Promise<boolean>
  create(
    root: AbsolutePath,
    start: { providerId: string; page: WindowConnection; current: () => boolean }
  ): Promise<NewChatWorktree>
}

/** Womit ein Start prüft, ob die Zustimmung fehlt, und einen früheren Worktree weiter vorbereitet. */
interface SetupParts extends Pick<GitWorktrees, 'needsApproval' | 'details'> {
  prepareAgain: PrepareAgain
  activity: WorktreeActivity
}

interface Kept {
  path: string
  branch: string
  /** Der Commit, auf dem er entstand. */
  head: string
}

export function chatWorktrees(
  parts: ChatWorktreeParts,
  { needsApproval, details, prepareAgain, activity }: SetupParts
): ChatWorktrees {
  /** Je Projekt der Worktree, dessen Vorbereitung nicht fertig wurde: Der nächste Start nimmt ihn, statt noch einen anzulegen. */
  const unfinished = new Map<AbsolutePath, Kept>()
  async function keep(root: AbsolutePath, path: string, branch: string): Promise<void> {
    const state = await details(root, path)
    if (state.ok && state.head) unfinished.set(root, { path, branch, head: state.head })
  }
  /** Ob er noch besteht, unverändert ist und niemand darin arbeitet. Den Branch prüft `prepareAgain`. */
  async function untouched(root: AbsolutePath, { path, head }: Kept): Promise<boolean> {
    const state = await details(root, path)
    if (!state.ok || state.head !== head || state.uncommitted?.length !== 0) return false
    return !(await prepareAgain.held(root, path, activity))
  }
  /** Nimmt den Worktree heraus, damit ihn kein zweiter Start zugleich bekommt. `undefined`: Er taugt nicht mehr. */
  async function resumed(
    root: AbsolutePath,
    allowed: (folder: string) => boolean
  ): Promise<NewChatWorktree | undefined> {
    const kept = unfinished.get(root)
    if (!kept) return
    unfinished.delete(root)
    if (!(await untouched(root, kept))) return
    const { path, branch } = kept
    const permitted = (folder: string) => folder === path && allowed(folder)
    const answer = await prepareAgain.run(root, path, activity, { branch, permitted, phase: () => {} })
    if (answer.ok || answer.reason === 'prepared') return { path, branch }
    if (answer.reason === 'missing' || answer.reason === 'unknown' || answer.reason === 'held') return
    unfinished.set(root, kept)
    return { reason: answer.reason === 'approval' ? 'setup' : 'worktree', branch }
  }
  async function shown(root: AbsolutePath) {
    const { unavailable, base, names, short, dirty } = await parts.worktrees.form(root, {})
    return unavailable || base === undefined || !names ? undefined : { base, names, short, dirty }
  }
  return {
    available: async (root) => !!(await shown(root)),
    async create(root, { providerId, page, current }) {
      const allowed = (folder: string) => current() && !!parts.chatAllowed?.(root, folder, providerId)
      const earlier = await resumed(root, allowed)
      if (earlier) return earlier
      const form = await shown(root)
      if (!form) return { reason: 'worktree' }
      const { base, short, names, dirty } = form
      const { branch, path } = names
      const permitted = (folder: string) => folder === path && allowed(folder)
      if (!permitted(path)) return { reason: 'worktree' }
      // Der neue Worktree beginnt beim Stand des Hauptordners; ohne offene Änderungen nennt er dieselben Befehle.
      if (!dirty && (await needsApproval(root))) return { reason: 'setup' }
      const result = await provisionShown(parts, root, {
        worktree: { kind: 'new', short, base, expected: { branch, path } },
        page,
        signal: new AbortController().signal,
        permitted
      })
      if (result.ok) return { path: result.path, branch }
      if ('worktree' in result && result.worktree) await keep(root, result.worktree, branch)
      const left = 'worktree' in result || 'incomplete' in result
      return { reason: 'setup' in result ? 'setup' : 'worktree', ...(left && { branch }) }
    }
  }
}
