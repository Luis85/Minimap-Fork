/**
 * Welche Interaktion ein Verweis im Terminal und der Eintrag im Sessionkopf öffnen (agent-driven-interactions/34,
 * bedienung.md „Direktlink in der Terminal-Session“): nur eine Interaktion der Session, deren Terminal den Verweis
 * zeigt, und nur eine, die dieses Fenster kennt (seine Umgebung). Die Session kommt vom Terminal, nie vom Verweis.
 * Eine abgeschlossene Interaktion öffnet trotzdem: Sie zeigt ihre Antwort.
 */
import type { SessionId } from '../../../shared/brands'
import type { FrameItem } from '../../../shared/interactions/frame'
import { interactionOfLink } from '../../../shared/interactions/terminal-link'
import { byUrgency } from './frame-words'

/** Warum ein Verweis nichts öffnet: kein bekanntes Ziel oder das einer anderen Session. */
type LinkRefusal = 'unknown' | 'other-session'

export function linkTarget(
  items: readonly FrameItem[],
  sessionId: SessionId,
  uri: string
): { item: FrameItem } | { reason: LinkRefusal } {
  const id = interactionOfLink(uri)
  const item = id && items.find((one) => one.interactionId === id)
  if (!item) return { reason: 'unknown' }
  return item.sessionId === sessionId ? { item } : { reason: 'other-session' }
}

/**
 * Was der Eintrag im Sessionkopf öffnet: die gewählte Interaktion, wenn sie zu dieser Session gehört (ihre Auswahl
 * und ihr Entwurf bleiben), sonst die dringendste der Session; ohne Interaktion der Session keinen Eintrag.
 */
export function headerTarget(
  items: readonly FrameItem[],
  sessionId: SessionId,
  chosen: string | undefined
): FrameItem | undefined {
  const own = items.filter((item) => item.sessionId === sessionId)
  return own.find((item) => item.interactionId === chosen) ?? [...own].sort(byUrgency)[0]
}

/** Die Art im Sessionkopf: Quiz und Bericht nach ihrem Zweck, eine reine Information als „Übersicht“. */
export type EntryKind = 'decision' | 'quiz' | 'report' | 'overview'

export const entryKindOf = (item: FrameItem): EntryKind =>
  item.purpose ?? (item.state === 'published' ? 'overview' : 'decision')
