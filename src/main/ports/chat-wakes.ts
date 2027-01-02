/**
 * Welche Chats Minimap weckt, über Neustarts hinweg: sobald sich eine Datei ändert, die ein Mensch wählte
 * (remote-control/124), bei Ereignissen, die der Agent des Chats selbst abonniert hat (138), oder nach Zeit (139).
 */
import type { AbsolutePath, EventId } from '../../shared/brands'
import type { WhereData } from '../../shared/contract/events/where'
import type { LinkRef } from '../../shared/sessions/chat-links'
import type { WokenBy } from '../../shared/sessions/woken-by'
import type { Disposable } from './disposable'

export interface FileWake {
  /** Relativ zum Projekt, mit `/`. */
  file: string
  /** Der feste Text, der in den Chat geht; der Inhalt der Datei gelangt nie hinein. */
  text: string
  /** Kennzeichen des Inhalts, der schon gemeldet ist. */
  seen: string
  /** Die Weckung, die gerade hinausgeht; nach einem Absturz sagt der Verlauf, ob sie ankam. */
  sent?: { id: string; content: string } | undefined
  /** Die Aufträge der letzten Weckungen; daran erkennt Minimap, ob dazwischen ein Mensch schrieb. */
  ids: string[]
  /** Das gekoppelte Gerät, das es festlegte; fehlt, wenn es am Rechner geschah oder vor remote-control/368. */
  by?: string | undefined
}

export interface HeardEvent {
  event: string
  where: WhereData
}
/** Ein verknüpftes Ziel, das ein Abo gerade hört; `since`: Früheres zählt nicht. */
export interface HeardLink extends LinkRef {
  since: number
  events: HeardEvent[]
}
/** Ein Abo auf eine Verknüpfung oder alle (remote-control/239). */
export interface LinksHeard {
  links: 'all' | LinkRef
  /** Nur diese Ereignisse; sonst alle, die zur Art gehören. */
  only?: string[] | undefined
  heard: HeardLink[]
  /** Die Schlüssel erledigter Ziele, etwa eines gemergten Pull Requests. */
  over: string[]
}

/** Worauf ein Abo hört: ein Ereignis des Katalogs mit seinem Filter, eine Datei des Projekts oder Verknüpfungen. */
export type SubscribedTo =
  | { event: string; where?: WhereData | undefined }
  | { file: string; seen: string }
  | LinksHeard

export interface Subscription {
  id: string
  to: SubscribedTo
  /** Endet mit der ersten Weckung. */
  once: boolean
  /** In Millisekunden seit 1970, wie jede Zeit hier. */
  since: number
  until: number
}

/** Was eintrat und noch nicht gemeldet ist; `line` ist die fertige Zeile der Nachricht. */
export interface WakeNews {
  id: string
  subscription: string
  line: string
  /** Die Verknüpfungen, wegen denen es zählt; ist keine mehr da, wird es nicht gemeldet. Fehlt bei anderen Abos. */
  links?: string[] | undefined
  /** Fehlt bei dem, was vor remote-control/233 eintrat. */
  by?: WokenBy | undefined
}

/** Die eine offene Wiedervorlage, um die der Agent bat (139). */
interface Again {
  id: string
  at: number
  /** Eine Zeile des Agenten; am Handy sichtbar und in der Weckung. */
  reason: string
}

export interface EventWakes {
  environment: AbsolutePath
  /** Der Mensch hat zugestimmt; `false`, seit er es entzog. */
  allowed: boolean
  /** Das gekoppelte Gerät, das zustimmte; fehlt, wenn es am Rechner geschah oder vor remote-control/368. */
  by?: string | undefined
  /** Das Ja galt ausdrücklich auch für Kommentare Fremder (236). */
  outsiders?: boolean | undefined
  items: Subscription[]
  news: WakeNews[]
  again?: Again | undefined
  /** Die zuletzt gesehenen Commits: Meldet sie danach ein anderes Ereignis, ist es nichts Neues (236). */
  heads?: { event: string; branch: string; commit: string }[] | undefined
  /** Bis hierhin sind die Ereignisse gelesen. */
  cursor?: { id: EventId; at: number } | undefined
  sent?: { id: string; news: string[] } | undefined
  /** Die letzten Weckungen als Auftrag und Zeit, für die Grenzen. */
  woken: { id: string; at: number }[]
}

/** Die tägliche Uhrzeit, die ein Mensch festlegte (139). */
export interface DailyWake {
  /** `HH:MM` nach der Uhr des Rechners. */
  time: string
  text: string
  /** Seit wann sie gilt oder wann sie zuletzt weckte; die nächste folgt darauf. */
  since: number
  sent?: { id: string; at: number } | undefined
  /** Wie bei `EventWakes`. */
  woken: { id: string; at: number }[]
  /** Das gekoppelte Gerät, das es festlegte; fehlt, wenn es am Rechner geschah oder vor remote-control/368. */
  by?: string | undefined
}

export interface ChatWake {
  file?: FileWake | undefined
  daily?: DailyWake | undefined
  events?: EventWakes | undefined
}

export interface ChatWakes {
  /** `session`: die Kennung des nativen Chats. */
  of(session: string): ChatWake | undefined
  sessions(): string[]
  /** Ohne `wake` oder ohne einen Teil darin ist es aus. `false`: Es ließ sich nicht speichern; dann bleibt es, wie es war. */
  save(session: string, wake: ChatWake | undefined): boolean
  /** Nach jedem Speichern. */
  onSaved(listener: () => void): Disposable
}
