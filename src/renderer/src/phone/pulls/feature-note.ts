/** Die eine Besonderheit eines Features (remote-control/325): Es braucht dich, sonst arbeitet der Autopilot oder ein Chat daran. */
import { Bot, CircleAlert, Clock } from '@lucide/vue'
import type { RemoteText } from '../../../../shared/i18n/remote'
import type { RowNote } from '../row-note'
import type { FeatureLine } from './feature-tree'

export function featureNote(
  { needing, feature: { chat }, pulls }: FeatureLine,
  { features, row }: RemoteText['pulls']
): RowNote | undefined {
  if (needing) return { text: features.needs(needing), icon: CircleAlert, tone: 'yours' }
  if (chat === 'waiting') return { text: features.chatWaits, icon: CircleAlert, tone: 'yours' }
  if (pulls.some(({ handover }) => handover === 'running'))
    return { text: row.autopilot.running, icon: Bot, tone: 'quiet' }
  if (chat || pulls.some((pull) => pull.chat === 'running')) return { text: row.chat, icon: Clock, tone: 'quiet' }
  return undefined
}
