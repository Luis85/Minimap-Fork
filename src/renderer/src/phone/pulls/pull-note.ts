/**
 * Die eine Besonderheit, die ein Pull Request in der Liste nennt (remote-control/315). Die Folge ist die Regel: Was dich
 * braucht, geht allem vor.
 */
import { Bot, CircleAlert, Clock, Lock } from '@lucide/vue'
import type { PullRequestsMessages } from '../../../../shared/i18n/de/pull-requests'
import type { RemoteText } from '../../../../shared/i18n/remote'
import { pullNeedsYou, type RemotePull } from '../../../../shared/remote/pulls'
import type { StateLook } from '../state-looks'
import { damageWord } from './pull-words'

interface PullNote {
  text: string
  icon: StateLook['icon']
  /** Farbe hat nur, was auf dich wartet, und eine beschädigte Akte. */
  tone: 'yours' | 'broken' | 'quiet'
}

type Noted = Pick<RemotePull, 'handover' | 'ci' | 'worked' | 'blocked' | 'blockers' | 'damage'>

export function pullNote(
  pull: Noted,
  /** Ein Chat dazu arbeitet gerade. */
  working: boolean,
  words: PullRequestsMessages,
  { row, lanes, blocked, blockedBy }: RemoteText['pulls']
): PullNote | undefined {
  if (pullNeedsYou(pull))
    return { text: pull.handover === 'question' ? row.answer : row.ci, icon: CircleAlert, tone: 'yours' }
  if (pull.blocked)
    return { text: pull.blockers.length ? blockedBy(pull.blockers.join(', ')) : blocked, icon: Lock, tone: 'quiet' }
  if (pull.handover === 'running') return { text: lanes.running, icon: Bot, tone: 'quiet' }
  if (working) return { text: row.chat, icon: Clock, tone: 'quiet' }
  if (pull.handover === 'queued') return { text: lanes.queued, icon: Clock, tone: 'quiet' }
  // Eine beschädigte Akte hält niemanden auf, sonst nennt sie in der Liste aber nichts.
  const text = damageWord(pull, words)
  return text ? { text, icon: CircleAlert, tone: 'broken' } : undefined
}
