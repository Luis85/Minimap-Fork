/** Eine Rückfrage zum Beiseitelegen ist je Fenster, Fassung und Versuch einmal verwendbar. */
import { randomUUID } from 'node:crypto'
import type { ConnectionId } from '../../shared/brands'
import type { FeedbackDraftStore } from '../ports/feedback-drafts'

type Failed = { reason: 'feedback-busy' | 'feedback-storage' | 'feedback-changed' | 'expired' }
type Offer =
  | { kind: 'move'; path: string }
  | { kind: 'backup'; path: string; source: string; reason: 'feedback-newer' | 'feedback-corrupt'; token: string }
type Prepared = { token: string; restart: () => 'saved' | 'changed' | 'unavailable' }

function failure(reason: 'changed' | 'unavailable'): Failed {
  return { reason: reason === 'changed' ? 'feedback-changed' : 'feedback-storage' }
}

export function createFeedbackRestart(store: FeedbackDraftStore, blocked: () => boolean, reset: () => void) {
  const offers = new Map<ConnectionId, Prepared>()

  function prepareRestart(window: ConnectionId): { value: Offer } | Failed {
    offers.delete(window)
    if (blocked()) return { reason: 'feedback-busy' }
    const prepared = store.prepareRestart?.()
    if (!prepared) return { reason: 'feedback-storage' }
    if ('reason' in prepared) return failure(prepared.reason)
    if (prepared.value.kind === 'move') return { value: prepared.value }
    const token = randomUUID()
    const { path, source, reason, restart } = prepared.value
    offers.set(window, { token, restart })
    return {
      value: {
        kind: 'backup',
        path,
        source,
        token,
        reason: reason === 'corrupt' ? 'feedback-corrupt' : 'feedback-newer'
      }
    }
  }

  function restart(window: ConnectionId, token: string): { value: true } | Failed {
    const offer = offers.get(window)
    if (!offer || offer.token !== token) return { reason: 'expired' }
    offers.delete(window)
    if (blocked()) return { reason: 'feedback-busy' }
    const result = offer.restart()
    if (result !== 'saved') return failure(result)
    offers.clear()
    reset()
    return { value: true }
  }

  return { prepareRestart, restart, forget: (window: ConnectionId) => offers.delete(window) }
}
