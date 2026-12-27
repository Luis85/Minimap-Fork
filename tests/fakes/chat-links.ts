import type { LinkFailure, LinkMark, LinkMarks, LinkPlaces, LinkTarget } from '@src/main/ports/chat-links'
import { onBoard, onlyMarked, sameLink, type LinkKind, type LinkRef } from '@src/shared/sessions/chat-links'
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
  const put = (ref: LinkRef, change: (sessions: readonly string[]) => readonly string[]) => {
    if (!state.saves) return state.failure
    state.targets = state.targets.map((one) => (sameLink(one, ref) ? { ...one, sessions: change(one.sessions) } : one))
    return undefined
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
    onlyInWorktree: async (_root, ref) => state.unmerged.some((one) => sameLink(one, ref)),
    link: async (_root, ref, { sessionId }) =>
      onlyMarked(ref.kind) ? undefined : put(ref, (sessions) => [...sessions, sessionId]),
    unlink: async (_root, ref, gone) =>
      onlyMarked(ref.kind)
        ? undefined
        : put(ref, (sessions) => sessions.filter((id) => !(gone as readonly string[]).includes(id)))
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
