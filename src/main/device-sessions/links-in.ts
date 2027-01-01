/** Welche Verknüpfungen eines Chats gelten (remote-control/238): die am Ziel und die Marken seines Agenten. */
import {
  onBoard,
  onlyMarked,
  sameLink,
  type ChatLink,
  type LinkKind,
  type LinkRef
} from '../../shared/sessions/chat-links'
import type { LinkMark, LinkTarget } from '../ports/chat-links'

/** Die Ziele des Projekts, wie dieser Chat sie sieht, und seine Verknüpfungen. */
export interface LinksNow {
  targets: LinkTarget[]
  unread: LinkKind[]
  links: ChatLink[]
}

/** Ein leerer Titel stand für keinen. */
const lostMark = ({ kind, id, title }: LinkMark) => ({ kind, id, ...(title && { title }) })

/** Was gilt: jede Verknüpfung am Ziel, dazu die Marken, deren Ziel fort oder gerade nicht zu lesen ist. */
export function linksIn(
  { targets, unread }: Pick<LinksNow, 'targets' | 'unread'>,
  marks: readonly LinkMark[],
  ids: readonly string[]
): ChatLink[] {
  const marked = (one: LinkRef) => marks.some((mark) => sameLink(mark, one))
  const carried = targets.filter((one) =>
    onlyMarked(one.kind) ? marked(one) : one.sessions.some((id) => ids.includes(id))
  )
  const strangers = carried.filter((one) => !marked(one))
  const renamed = new Map<LinkTarget, string>()
  const lost: ChatLink[] = []
  for (const mark of marks) {
    if (targets.some((one) => sameLink(one, mark))) continue
    if (unread.includes(mark.kind)) {
      lost.push({ ...lostMark(mark), by: 'agent' })
      continue
    }
    // Die Verknüpfung zieht mit ihrem Ziel um. Der gleiche Titel gehört dazu: Sonst gälte als die des
    // Agenten, was ein Mensch danach verknüpfte.
    const moved = strangers.find(
      (one) => onBoard(one.kind) && one.kind === mark.kind && one.title === mark.title && !renamed.has(one)
    )
    if (moved) renamed.set(moved, mark.id)
    else lost.push({ ...lostMark(mark), state: 'gone', by: 'agent' })
  }
  const shown = ({ kind, id, title, state, sessions, onlyLinked = [] }: LinkTarget): Omit<ChatLink, 'by'> => ({
    ...{ kind, id, ...(title && { title }), ...(state && { state }) },
    ...(kind === 'ticket' &&
      sessions.some((one) => ids.includes(one) && !onlyLinked.includes(one)) && { working: true as const })
  })
  return [
    ...carried.map((one): ChatLink => {
      const was = renamed.get(one)
      return {
        ...shown(one),
        by: marked(one) || was !== undefined ? 'agent' : 'human',
        ...(was !== undefined && { was })
      }
    }),
    ...lost
  ]
}
