import { next, type LifecycleEvent, type LifecycleEffect } from '../terminal/terminal-lifecycle'
import type { SessionId } from '../brands'
import type { AccessStep, SessionAccess } from './session-access-model'

/** Eine automatisierte Eingabe belegt das Terminal bis zum Ende derselben Aktion. */
export function beginTyping(state: SessionAccess, sessionId: SessionId, kind: 'prompt' | 'rename'): AccessStep {
  if (sessionId in state.typing)
    return { state, effects: [{ kind: kind === 'rename' ? 'rename-refused' : 'prompt-refused', sessionId }] }
  return { state: { ...state, typing: { ...state.typing, [sessionId]: kind } }, effects: [] }
}
export function endTyping(state: SessionAccess, sessionId: SessionId, kind: 'prompt' | 'rename'): AccessStep {
  if (state.typing[sessionId] !== kind) return { state, effects: [] }
  const { [sessionId]: _gone, ...typing } = state.typing
  const { [sessionId]: waiting, ...queuedKeys } = state.queuedKeys
  const effects = (waiting ?? []).flatMap(({ owner, pty, data }) =>
    next(state.terminals, { type: 'write', sessionId, owner, data }).effects.filter(
      (effect) => effect.kind === 'write' && effect.pty === pty
    )
  )
  return { state: { ...state, typing, queuedKeys }, effects }
}

/** Nur bereits zugelassene Eingaben vormerken. Eine neue PTY übernimmt keine Tasten von der alten. */
export function queueKeys(
  state: SessionAccess,
  event: Extract<LifecycleEvent, { type: 'write' }>,
  effect: LifecycleEffect | undefined
): AccessStep {
  if (effect?.kind !== 'write') return { state, effects: [] }
  const queued = state.queuedKeys[event.sessionId] ?? []
  return {
    state: {
      ...state,
      queuedKeys: {
        ...state.queuedKeys,
        [event.sessionId]: [...queued, { owner: event.owner, pty: effect.pty, data: event.data }]
      }
    },
    effects: []
  }
}
