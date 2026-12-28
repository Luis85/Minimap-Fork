/**
 * Einträge aus Minimap an einer Nachricht vom Handy (remote-control/246): was die Suche findet und was davon mitgeht. Vom
 * Handy kommt nur die Kennung; was dahintersteht, liest der Rechner beim Senden neu.
 */
import * as v from 'valibot'
import { sessionStatuses } from '../session'
import { minimapItemKind } from '../sessions/minimap-item'
import { phoneView, type PhoneView } from '../sessions/minimap-view'

/** So viele Einträge trägt eine Nachricht. */
export const MAX_MENTIONS = 10
/** So lang ist eine Eingabe der Suche höchstens. */
export const MAX_FIND = 200

/** `id`: bei der Session ihre Kennung fürs Handy, bei Ticket und Datei der Pfad im Projekt, sonst die eigene Kennung. */
const itemRef = { kind: minimapItemKind, id: v.pipe(v.string(), v.nonEmpty(), v.maxLength(1000)) }
/** Dazu die Ansicht am Handy (remote-control/291), höchstens eine; sie steht ganz in `view`. */
const mentionKind = v.picklist([...minimapItemKind.options, 'view'])
export type MentionKind = v.InferOutput<typeof mentionKind>
const mentionRef = { ...itemRef, kind: mentionKind, view: v.exactOptional(phoneView) }
export type RemoteMentionRef = { kind: MentionKind; id: string; view?: PhoneView }
/** So hängt eine Ansicht an einer Nachricht. */
export const viewMention = (view: PhoneView): RemoteMention => ({
  kind: 'view',
  id: String(view.at),
  title: view.title,
  view
})
/** Was zum Rechner geht: nie der Titel eines Eintrags. */
export const refOf = ({ kind, id, view }: RemoteMentionRef): RemoteMentionRef => ({ kind, id, ...(view && { view }) })

/** Worin gesucht wird: im Projekt eines Chats oder in dem, wo einer beginnen soll. */
export type FindScope = { session: string } | { project: string }

export const mentionKey = ({ kind, id }: RemoteMentionRef): string => `${kind} ${id}`

export const remoteMentionRefs = v.optional(
  v.pipe(
    v.array(
      v.pipe(
        v.strictObject(mentionRef),
        v.check(({ kind, view }) => (kind === 'view') === !!view)
      )
    ),
    v.minLength(1),
    v.maxLength(MAX_MENTIONS),
    v.check((all) => new Set(all.map(mentionKey)).size === all.length),
    v.check((all) => all.filter(({ kind }) => kind === 'view').length < 2)
  )
)

/** Ein gewählter Eintrag mit seinem Titel, wie ihn das Handy zeigt. */
export const remoteMention = v.object({ ...mentionRef, title: v.string() })
export type RemoteMention = v.InferOutput<typeof remoteMention>

/** Einer, den es beim Senden nicht mehr gab. */
export const missingRef = v.object(mentionRef)

const part = v.object({ text: v.string(), match: v.boolean() })
const found = v.object({
  ...itemRef,
  /** Der Titel, die Stellen zur Eingabe markiert. */
  parts: v.array(part),
  /** Die Nummer eines Tickets. */
  number: v.optional(part),
  /** Ordner, Feature oder Ticket, zu dem es gehört. */
  context: v.optional(v.string()),
  status: v.optional(v.picklist([...sessionStatuses, 'closed'])),
  /** Wann die Session zuletzt etwas tat. */
  at: v.optional(v.number())
})
export type RemoteHit = v.InferOutput<typeof found>

const groups = { sessions: v.array(found), tickets: v.array(found), files: v.array(found) }
/** `tickets` sind auch Features und Epics, wie in der Suche am Rechner. */
export type MentionGroup = keyof typeof groups
export const mentionGroups = ['sessions', 'tickets', 'files'] as const satisfies readonly MentionGroup[]

export const remoteFound = v.object({
  ...groups,
  /** Zuletzt am Rechner geöffnet; nur ohne Eingabe. */
  recent: v.optional(v.object(groups)),
  /** Hier gibt es mehr Treffer. */
  more: v.array(v.picklist(mentionGroups)),
  /** Die Dateien werden noch gelesen. */
  pending: v.optional(v.literal(true)),
  /** Die Tickets ließen sich nicht lesen. */
  unread: v.optional(v.literal(true))
})
export type RemoteFound = v.InferOutput<typeof remoteFound>
