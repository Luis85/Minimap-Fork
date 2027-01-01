import type { LinkFailure, LinkMark, LinkMarks, LinkPlaces, LinkTarget } from '@src/main/ports/chat-links'
import {
  onBoard,
  onlyMarked,
  onlyOne,
  sameLink,
  type LinkKind,
  type LinkRef,
  type LinkWish
} from '@src/shared/sessions/chat-links'
import { createSerially } from '@src/shared/util/serially'

/** Ziele im Speicher; `targets`, `unread` und `saves` lassen sich im Test ändern. */
export function memoryLinks(targets: LinkTarget[] = []) {
  const saved = new Map<string, readonly LinkMark[]>()
  const listeners = new Set<(session: string) => void>()
  const state = {
    targets,
    unread: [] as LinkKind[],
    saves: true,
    failure: 'unavailable' as LinkFailure,
    unmerged: [] as LinkRef[]
  }
  const put = (ref: LinkRef, change: (one: LinkTarget) => LinkTarget) => {
    if (onlyMarked(ref.kind)) return undefined
    if (!state.saves) return state.failure
    state.targets = state.targets.map((one) => (sameLink(one, ref) ? change(one) : one))
    return undefined
  }
  const without = (all: readonly string[] | undefined, gone: readonly string[]) =>
    all?.filter((id) => !gone.includes(id))
  const orNone = (ids: readonly string[]) => (ids.length ? ids : undefined)
  /** Wer danach bloß verknüpft ist: ohne `working` eine neue Session am Ticket; `working` nimmt sie heraus. */
  function onlyLinkedAfter(one: LinkTarget, session: string, { working }: LinkWish): readonly string[] {
    const before = one.onlyLinked ?? []
    if (working) return before.filter((id) => id !== session)
    return one.kind === 'ticket' && !one.sessions.includes(session) ? [...before, session] : before
  }
  const joined = (one: LinkTarget, session: string, wish: LinkWish): LinkTarget => ({
    ...one,
    sessions: [...new Set([...one.sessions, session])],
    onlyLinked: orNone(onlyLinkedAfter(one, session, wish))
  })
  /** Wie die echte Ablage (`attachSession`): Ein neuer Arbeitsstand löst die Session still von jedem anderen. */
  const leaveOthers = (ref: LinkRef, session: string) => {
    state.targets = state.targets.map((one) =>
      one.kind === ref.kind && !sameLink(one, ref)
        ? { ...one, sessions: one.sessions.filter((id) => id !== session) }
        : one
    )
  }
  /** Ein Mensch verknüpft am Rechner: Tickets und Features merken es sich in ihrer Datei. */
  const inFile = (ref: LinkRef, session: string) => {
    state.targets = state.targets.map((one) =>
      sameLink(one, ref)
        ? {
            ...one,
            sessions: [...one.sessions, session],
            ...(onBoard(ref.kind) && { written: { file: `${ref.id}.md`, sessions: [session] } })
          }
        : one
    )
  }
  const places: LinkPlaces = {
    targets: async () => ({ targets: state.targets, unread: state.unread }),
    sourceOf: async (_root, ref) =>
      state.targets.some((one) => sameLink(one, ref)) ? { title: ref.id, text: 'Text' } : undefined,
    ticketSessions: async (_root, id) =>
      state.targets.find((one) => sameLink(one, { kind: 'ticket', id }))?.sessions ?? [],
    onlyInWorktree: async (_root, refs) => refs.map((ref) => state.unmerged.some((one) => sameLink(one, ref))),
    link: async (_root, wishes, { sessionId }) =>
      wishes.map((wish) => {
        const failure = put(wish, (one) => joined(one, sessionId, wish))
        if (failure === undefined && onlyOne(wish.kind)) leaveOthers(wish, sessionId)
        return failure
      }),
    unlink: async (_root, refs, gone) =>
      refs.map((ref) =>
        put(ref, (one) => ({
          ...one,
          sessions: without(one.sessions, gone) ?? [],
          onlyLinked: without(one.onlyLinked, gone)
        }))
      )
  }
  const marks: LinkMarks = {
    of: (session) => saved.get(session) ?? [],
    save(session, links) {
      saved.set(session, links)
      listeners.forEach((listener) => listener(session))
      return true
    },
    onSaved(listener) {
      listeners.add(listener)
      return { dispose: () => void listeners.delete(listener) }
    }
  }
  return { state, saved, inFile, places, marks, serially: createSerially() }
}
