/** Stand, Änderungen und ausdrückliche Aktionen für den Update-Eintrag im Fenster. */
import { updateRestart, updateState } from '../updates/types'
import { event, none, request } from './define'

export const updates = {
  state: request('updates.state', { in: none, out: updateState, reads: true }),
  changed: event('updates.changed', updateState, { role: 'state' }),
  check: request('updates.check', { in: none, out: updateState }),
  restart: request('updates.restart', { in: none, out: updateRestart })
}
