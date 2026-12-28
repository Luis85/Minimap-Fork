import type { UpdateReason, UpdateRelease, UpdateState } from './types'

type Action =
  | { type: 'check' }
  | { type: 'unverified'; reason: UpdateReason }
  | { type: 'stableOnly' }
  | { type: 'found'; release: UpdateRelease }
  | { type: 'current' }
  | { type: 'download' }
  | { type: 'downloaded' | 'processes'; deferred?: 'busy' | 'unknown' }
  | { type: 'failed'; reason: UpdateReason; manual: boolean }

/** Ein fertiger Download bleibt bis zum Beenden erhalten. Verspätete Ergebnisse ändern nichts. */
export function transition(state: UpdateState, action: Action): UpdateState {
  switch (action.type) {
    case 'stableOnly':
      return 'release' in state && state.release.version.includes('-') ? { status: 'idle', checked: false } : state
    case 'unverified':
      return state.status === 'checking' ? { status: 'cached', reason: action.reason } : state
    case 'check':
      return state.status === 'cached' ||
        state.status === 'idle' ||
        state.status === 'failed' ||
        state.status === 'notice'
        ? { status: 'checking' }
        : state
    case 'current':
      return state.status === 'checking' ? { status: 'idle', checked: true } : state
    case 'found':
      return state.status === 'checking'
        ? { status: action.release.mode === 'notice' ? 'notice' : 'available', release: action.release }
        : state
    case 'download':
      return state.status === 'available' ? { status: 'downloading', release: state.release } : state
    case 'downloaded':
      return state.status === 'downloading' ? ready(state.release, action.deferred) : state
    case 'processes':
      return state.status === 'ready' ? ready(state.release, action.deferred) : state
    case 'failed':
      return state.status === 'checking' || state.status === 'downloading'
        ? { status: 'failed', reason: action.reason, manual: action.manual }
        : state
  }
}

function ready(release: UpdateRelease, deferred?: 'busy' | 'unknown'): UpdateState {
  return { status: 'ready', release, ...(deferred && { deferred }) }
}
