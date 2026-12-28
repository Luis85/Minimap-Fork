/** Dieselben Zustände und Fehlergründe in „Über Minimap“, bei der Prüfung und in den Details. */
import type { Messages } from '../i18n'
import type { UpdateReason, UpdateState } from './types'

export function updateReason(reason: UpdateReason, text: Messages): string {
  return text.dialogs.updateFailure.reasons[reason]
}

export function updateStatus(state: UpdateState, text: Messages): string {
  const words = text.dialogs.updates
  switch (state.status) {
    case 'off':
      return words.off
    case 'cached':
      return words.cached(state.reason && updateReason(state.reason, text))
    case 'idle':
      return state.checked ? words.current : words.unchecked
    case 'checking':
      return words.checking
    case 'available':
    case 'notice':
      return words.available(state.release.version)
    case 'downloading':
      return words.downloading(state.release.version)
    case 'ready': {
      const ready = words.ready(state.release.version)
      if (!state.deferred) return ready
      return ready + ' ' + (state.deferred === 'busy' ? words.deferredBusy : words.deferredUnknown)
    }
    case 'failed':
      return words.failed(updateReason(state.reason, text))
  }
}
