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

export function chatWorktrees(parts: ChatWorktreeParts): ChatWorktrees {
  async function shown(root: AbsolutePath) {
    const { unavailable, base, names, short } = await parts.worktrees.form(root, {})
    return unavailable || base === undefined || !names ? undefined : { base, names, short }
  }
  return {
    available: async (root) => !!(await shown(root)),
    async create(root, { providerId, page, current }) {
      const form = await shown(root)
      if (!form) return { reason: 'worktree' }
      const { base, short, names } = form
      const { branch, path } = names
      const permitted = (folder: string) =>
        current() && folder === path && !!parts.chatAllowed?.(root, folder, providerId)
      const result = await provisionShown(parts, root, {
        worktree: { kind: 'new', short, base, expected: { branch, path } },
        page,
        signal: new AbortController().signal,
        permitted
      })
      if (result.ok) return { path: result.path, branch }
      const left = 'worktree' in result || 'incomplete' in result
      return { reason: 'setup' in result ? 'setup' : 'worktree', ...(left && { branch }) }
    }
  }
}
