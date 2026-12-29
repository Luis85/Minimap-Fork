/**
 * Arbeitsstände als Ziele der Verknüpfungen eines Chats (remote-control/238): Verknüpft ist der Stand, in den die Session
 * schreibt, höchstens einer. Rechte hängen an Freigaben, nicht daran; der Agent sieht nur Stände, die er lesen darf.
 */
import type { AbsolutePath, SessionId } from '../../../shared/brands'
import { workContexts as entries } from '../../../shared/contract/work-contexts'
import { messages } from '../../../shared/i18n/current'
import { baseContext, baseText } from '../../../shared/work-contexts/base-context'
import type { WorkContextSummary } from '../../../shared/work-contexts/model'
import type { LinkChat, LinkTarget } from '../../ports/chat-links'
import type { WindowRegistry } from '../../ports/window-registry'
import { recipientOf, type WorkContexts } from '../../work-contexts'
import { publish } from '../../page/publish'

export interface ContextPlaceParts {
  workContexts: Pick<
    WorkContexts,
    'as' | 'archive' | 'sessionLinks' | 'sources' | 'structure' | 'access' | 'attachSession' | 'detachSession'
  >
  registry: Pick<WindowRegistry, 'environmentPages'>
}

export function contextPlaces({ workContexts: contexts, registry }: ContextPlaceParts) {
  const owner = () => contexts.as({ kind: 'user' })

  async function linksOf(root: AbsolutePath): Promise<{ session: string; contextId: string }[] | undefined> {
    const read = await contexts.sessionLinks(root)
    return 'value' in read ? read.value.links.filter(({ role }) => role === 'target') : undefined
  }
  /** Offene Fenster lesen die Beziehungen neu, und bei einem abgelösten Stand auch seine Rechte. */
  function announce(released: readonly string[]): void {
    const at = Date.now()
    for (const { page } of registry.environmentPages()) {
      for (const id of released) publish(page, entries.accessChanged, { id, at })
      publish(page, entries.sessionsChanged, { at })
    }
  }
  return {
    /** Ohne Projekt oder Bestand ist nichts bekannt. */
    async targets(root: AbsolutePath, chat: LinkChat, human: boolean): Promise<LinkTarget[] | undefined> {
      const [links, listed, archived, seen, sources] = await Promise.all([
        linksOf(root),
        owner().list(root),
        contexts.archive(root),
        contexts.as(recipientOf(chat)).list(root),
        contexts.sources(root, chat.sessionId)
      ])
      if (!links || !('value' in listed) || !('value' in archived) || !('value' in seen) || !('value' in sources))
        return undefined
      const readable = new Set(seen.value.map(({ id }) => id))
      const reads = new Set(sources.value.sources.map(({ contextId }) => contextId))
      const target = ({ id, title, state }: WorkContextSummary): LinkTarget[] => {
        const sessions = links.filter(({ contextId }) => contextId === id).map(({ session }) => session)
        const shown = human || readable.has(id)
        if (!shown && !sessions.length) return []
        return [
          {
            ...{ kind: 'work-context' as const, id, sessions },
            ...(shown && { title }),
            ...(state === 'completed' && { state: 'done' as const }),
            ...(state === 'archived' && { state: 'closed' as const }),
            ...(reads.has(id) && { read: true as const })
          }
        ]
      }
      return [...listed.value, ...archived.value].flatMap(target)
    },
    async sourceOf(root: AbsolutePath, id: string) {
      const [read, layout, access] = await Promise.all([
        owner().read(root, id),
        contexts.structure(root, id),
        contexts.access(root, id)
      ])
      if (!('value' in read) || !('value' in layout) || !('value' in access)) return undefined
      const { title, revision, entries: content } = read.value
      const { kinds, tasks } = messages().workContextStructure
      // Private Abschnitte bleiben am Rechner.
      const base = baseContext(content, layout.value, access.value.sections)
      return { title, text: baseText(title, revision, base, { kinds, ...tasks }) }
    },
    async link(root: AbsolutePath, id: string, chat: LinkChat): Promise<boolean> {
      const before = (await linksOf(root))?.filter(({ session }) => session === chat.sessionId) ?? []
      const linked = 'value' in (await contexts.attachSession(root, id, chat, undefined, false))
      if (linked) announce(before.flatMap(({ contextId }) => (contextId === id ? [] : [contextId])))
      return linked
    },
    async unlink(root: AbsolutePath, id: string, sessions: readonly SessionId[]): Promise<boolean> {
      const links = await linksOf(root)
      if (!links) return false
      const own = links.filter(({ contextId, session }) => contextId === id && sessions.some((one) => one === session))
      for (const { session } of own) if (!('value' in (await contexts.detachSession(root, session)))) return false
      if (own.length) announce([id])
      return true
    }
  }
}
