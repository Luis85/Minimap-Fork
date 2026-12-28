/**
 * Die eine Besonderheit, die ein Pull Request in der Liste nennt (remote-control/315). Die Folge ist die Regel: Was dich
 * braucht, geht allem vor, auch wenn es zugeklappt darunter steht (317).
 */
import { Bot, CircleAlert, CircleCheck, Clock, Lock } from '@lucide/vue'
import type { PullRequestsMessages } from '../../../../shared/i18n/de/pull-requests'
import type { RemoteText } from '../../../../shared/i18n/remote'
import { pullWaits, type RemotePull } from '../../../../shared/remote/pulls'
import type { StateLook } from '../state-looks'
import { damageWord } from './pull-words'

interface PullNote {
  text: string
  icon: StateLook['icon']
  /** Farbe hat nur, was auf dich wartet, und eine beschädigte Akte. */
  tone: 'yours' | 'broken' | 'quiet'
}

type Noted = Parameters<typeof pullWaits>[0] & Pick<RemotePull, 'blockers' | 'damage'>

/** Hier ist nichts im Weg, es fehlt nur dein Schritt. */
const ready: ReadonlySet<string> = new Set(['review', 'merge'])

export function pullNote(
  pull: Noted,
  messages: PullRequestsMessages,
  { row, blocked, blockedBy }: RemoteText['pulls'],
  /** Wie viele unter ihm dich brauchen, solange er zugeklappt ist. */
  below = 0
): PullNote | undefined {
  const waits = pullWaits(pull)
  if (below) {
    const words = [waits && row.waits[waits], row.waitsBelow(below)]
    return { text: words.filter(Boolean).join(' · '), icon: CircleAlert, tone: 'yours' }
  }
  if (waits) return { text: row.waits[waits], icon: ready.has(waits) ? CircleCheck : CircleAlert, tone: 'yours' }
  if (pull.blocked)
    return { text: pull.blockers.length ? blockedBy(pull.blockers.join(', ')) : blocked, icon: Lock, tone: 'quiet' }
  if (pull.handover === 'running') return { text: row.autopilot.running, icon: Bot, tone: 'quiet' }
  if (pull.chat === 'running') return { text: row.chat, icon: Clock, tone: 'quiet' }
  if (pull.handover === 'queued') return { text: row.autopilot.queued, icon: Clock, tone: 'quiet' }
  // Eine beschädigte Akte hält niemanden auf, sonst nennt sie in der Liste aber nichts.
  const text = damageWord(pull, messages)
  return text ? { text, icon: CircleAlert, tone: 'broken' } : undefined
}
