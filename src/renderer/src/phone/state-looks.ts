/**
 * Zeichen und Farbe jedes Stands, für alle Ansichten (remote-control/133). Das Wort kommt aus dem Katalog und steht immer
 * daneben (`StateWord.vue`). Tickets fehlen: Ihre Stände sind die Spalten des Projekts und haben keine Farbe.
 */
import {
  Bot,
  Check,
  CircleSlash,
  Clock,
  Eye,
  GitPullRequest,
  Lock,
  MessageCircleQuestionMark,
  Play,
  Square,
  X
} from '@lucide/vue'
import type { Component } from 'vue'
import type { RemoteRow } from '../../../shared/remote'
import type { PrCheckState } from '../../../shared/pull-request-view'
import type { Lane } from './pulls/pull-list'

export interface StateLook {
  tone: 'warning' | 'info' | 'success' | 'error' | 'neutral'
  icon: Component
}

export const chatLooks: Record<RemoteRow['status'], StateLook> = {
  'needs-you': { tone: 'warning', icon: MessageCircleQuestionMark },
  running: { tone: 'info', icon: Play },
  free: { tone: 'success', icon: Check },
  ended: { tone: 'neutral', icon: Square }
}

export const pullLooks: Record<Lane, StateLook> = {
  question: chatLooks['needs-you'],
  running: { tone: 'info', icon: Bot },
  queued: { tone: 'neutral', icon: Clock },
  review: { tone: 'success', icon: Eye },
  open: { tone: 'neutral', icon: GitPullRequest }
}

export const checkLooks: Record<PrCheckState, StateLook> = {
  passed: { tone: 'success', icon: Check },
  failed: { tone: 'error', icon: X },
  running: { tone: 'info', icon: Play },
  skipped: { tone: 'neutral', icon: CircleSlash },
  cancelled: { tone: 'neutral', icon: Square },
  unknown: { tone: 'neutral', icon: Clock }
}

/** Ein Agent, dessen Fassung noch niemand freigab. */
export const unapprovedLook: StateLook = { tone: 'warning', icon: Lock }
