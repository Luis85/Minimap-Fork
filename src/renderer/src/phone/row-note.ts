/** Was eine Zeile einer Liste als Besonderheit nennt (`RowNote.vue`). */
import type { StateLook } from './state-looks'

export interface RowNote {
  text: string
  icon: StateLook['icon']
  /** Farbe hat nur, was auf dich wartet, und Beschädigtes. */
  tone: 'yours' | 'broken' | 'quiet'
}
