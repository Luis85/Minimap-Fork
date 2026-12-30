/**
 * Zeichen und Farbe jedes Stands, für alle Ansichten (remote-control/133). Das Wort kommt aus dem Katalog und steht immer
 * daneben (`StateWord.vue`). Tickets fehlen: Ihre Stände sind die Spalten des Projekts und haben keine Farbe.
 */
import { Bot, Check, CircleSlash, Clock, Lock, MessageCircleQuestionMark, Play, Square, X } from '@lucide/vue'
import type { RemoteRow } from '../../../shared/remote'
import type { RemoteCheck } from '../../../shared/remote/checks'
import type { PrCheckState } from '../../../shared/pull-request-view'
import type { Handover } from '../../../shared/pull-request-handover'

export interface StateLook {
  tone: 'warning' | 'info' | 'success' | 'error' | 'neutral'
  icon: typeof Bot
}

export const chatLooks: Record<RemoteRow['status'], StateLook> = {
  'needs-you': { tone: 'warning', icon: MessageCircleQuestionMark },
  running: { tone: 'info', icon: Play },
  free: { tone: 'success', icon: Check },
  ended: { tone: 'neutral', icon: Square }
}

export const pullLooks: Record<Handover, StateLook> = {
  question: chatLooks['needs-you'],
  running: { tone: 'info', icon: Bot },
  queued: { tone: 'neutral', icon: Clock }
}

export const checkLooks: Record<PrCheckState, StateLook> = {
  passed: { tone: 'success', icon: Check },
  failed: { tone: 'error', icon: X },
  running: { tone: 'info', icon: Play },
  skipped: { tone: 'neutral', icon: CircleSlash },
  cancelled: { tone: 'neutral', icon: Square },
  unknown: { tone: 'neutral', icon: Clock }
}

/** Ein Lauf eines eigenen Checks. */
export const runLooks: Record<RemoteCheck['runs'][number]['state'], StateLook> = {
  passed: checkLooks.passed,
  failed: checkLooks.failed,
  running: checkLooks.running,
  held: { tone: 'warning', icon: Clock },
  cancelled: checkLooks.cancelled,
  broken: { tone: 'error', icon: CircleSlash }
}
export const neverRunLook: StateLook = { tone: 'neutral', icon: Clock }

/** Ein Agent, dessen Fassung noch niemand freigab. */
export const unapprovedLook: StateLook = { tone: 'warning', icon: Lock }
