/**
 * Was der Verlauf eines Chats fürs Handy über die Nachrichten hinaus trägt: angehängte Sessions unter der Kennung, die es
 * kennt (remote-control/246), die Karten der Berichte seines Agenten (143) und antippbare Verweise (275).
 */
import type { SessionId } from '../../shared/brands'
import type { PromptTextOf } from '../../shared/prompts/text-of'
import type { RemoteHistory } from '../../shared/remote'
import type { ChatReferences } from './chat-references'
import { withSessions } from './mentioned-sessions'
import { withPages } from './page-cards'
import type { remotePages } from './pages'
import type { NativeItem } from './sources'
import type { RemoteTarget } from './visible-sessions'

interface DecorationParts {
  chatAt: (target: RemoteTarget) => NativeItem | undefined
  /** Die Kennung, unter der das Handy eine Session kennt; `kind` fehlt bei einer aus einem Terminal. */
  knownId: (session: { kind?: 'native'; id: SessionId }) => string | undefined
  pages: Pick<ReturnType<typeof remotePages>, 'ofChat'>
  named: Pick<ChatReferences, 'linked'>
  text: PromptTextOf
}

/** Ein Chat, dessen Projekt zu ist, und eine Session aus einem Terminal bekommen nur die Kennungen. */
export function decoratedHistory({ chatAt, knownId, pages, named, text }: DecorationParts) {
  return async (target: RemoteTarget, history: RemoteHistory): Promise<RemoteHistory> => {
    const { environment, session, open } = target
    const item = open ? chatAt(target) : undefined
    const shown = withSessions(history, ({ id }) => knownId({ kind: 'native', id }) ?? knownId({ id }))
    if (!item) return shown
    const [cards, linked] = await Promise.all([
      pages.ofChat(environment, session.id),
      named.linked(shown, item, environment)
    ])
    return withPages(linked, item, cards, text)
  }
}
