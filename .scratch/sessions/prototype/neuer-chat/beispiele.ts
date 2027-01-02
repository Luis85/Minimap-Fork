/** Erfundene Karten für beide Entwürfe. */
import type { Decision, Prototype } from './teile'

export const openDecision = (): Decision => ({
  kind: 'decision',
  id: 'dauer',
  title: 'Dauer der Anmeldung',
  question: 'Wie lange soll eine Anmeldung auf fremden Geräten halten?',
  options: ['Gar nicht, jedes Mal fragen', '12 Stunden', '7 Tage'],
  state: 'open'
})
export const firstPrototype = (): Prototype => ({ kind: 'prototype', id: 'anmeldung', title: 'Anmeldung', version: 1, state: 'new' })
