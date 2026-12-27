/**
 * Verweise auf Tickets und Pull Requests im Verlauf eines Chats (remote-control/275): welche antippbar sind, und der Text
 * eines Tickets, das der Chat nennt. Ein anderes öffnet dieser Weg nicht.
 */
import { linkParts, linksOfTexts, type ReportLink } from '../../shared/interactions/report-links'
import type { PromptTextOf } from '../../shared/prompts/text-of'
import type { RemoteHistory } from '../../shared/remote'
import type { RemoteLinked } from '../../shared/remote/about'
import { chatHistory } from '../../shared/remote/chat-history'
import type { HistoryEntry } from '../../shared/session'
import type { LinkRef } from '../../shared/sessions/chat-links'
import { inheritedTalks, type NativeSessions } from '../sessions'
import type { ChatLinks } from './chat-links'
import { readDocument } from './documents'
import type { ProjectReferences } from './references'
import type { NativeItem, RemoteSources } from './sources'
import type { RemoteTarget } from './visible-sessions'

type Project = RemoteTarget['environment']
interface ChatReferenceParts {
  references: ProjectReferences
  links: Pick<ChatLinks, 'of'>
  sessions: Pick<NativeSessions, 'find'>
  sources: Pick<RemoteSources, 'files' | 'links' | 'promptText'>
}

const textsOf = (entries: readonly HistoryEntry[]): string[] =>
  entries.flatMap((entry) => (entry.kind === 'message' ? [entry.text] : []))
const isLoose = (link: ReportLink): boolean => !('pull' in link) && link.area === undefined

/** Alles, was in diesem Chat gesagt wurde, auch im geerbten Teil. */
function saidIn({ entry }: NativeItem, sessions: ChatReferenceParts['sessions'], text: PromptTextOf): string[] {
  const inherited = inheritedTalks((id) => {
    const found = sessions.find(entry.environment, id)
    return 'value' in found ? found.value.entry : undefined
  }, entry)
  const history = [...inherited.flatMap(({ turns }) => turns), ...entry.conversation.history]
  return textsOf(chatHistory({ entry: { cwd: entry.cwd, conversation: { history } } }, text))
}

export function chatReferences({ references, links, sessions, sources }: ChatReferenceParts) {
  /** Der Bereich, an dem der Chat arbeitet, wenn es genau einer ist: sein Feature oder das seines Tickets. */
  async function areaOf(item: NativeItem): Promise<string | undefined> {
    const areas = new Set(
      ((await links.of(item)) ?? []).flatMap(({ kind, id, state }) =>
        state !== 'gone' && (kind === 'feature' || kind === 'ticket') ? (id.split('/')[0] ?? []) : []
      )
    )
    return areas.size === 1 ? [...areas][0] : undefined
  }
  const foldersOf = ({ entry }: NativeItem, { path }: Project) => new Set([entry.cwd, path])

  return {
    async linked(history: RemoteHistory, item: NativeItem, project: Project): Promise<RemoteHistory> {
      const named = linksOfTexts(textsOf(history.entries))
      if (!named.size) return history
      const area = [...named.values()].some(isLoose) ? await areaOf(item) : undefined
      const found = await references.linksOf(named, project, foldersOf(item, project), area)
      return Object.keys(found).length ? { ...history, links: found } : history
    },
    /** Ein Ticket, das der Chat nennt, und die Sessions, die daran hängen. */
    async ticket(
      item: NativeItem,
      project: Project,
      { kind, id }: LinkRef
    ): Promise<{ read: RemoteLinked; sessions: readonly string[] } | undefined> {
      const [asked] = linkParts(id)
      const wanted = kind === 'ticket' && asked?.text === id ? asked.link : undefined
      if (!wanted || 'pull' in wanted || wanted.area === undefined) return undefined
      const { area, number } = wanted
      const same = [...linksOfTexts(saidIn(item, sessions, sources.promptText)).values()].filter(
        (link) => !('pull' in link) && Number(link.number) === Number(number)
      )
      const isNamed =
        same.some((link) => !('pull' in link) && link.area === area) ||
        (same.some(isLoose) && (await areaOf(item)) === area)
      const file = isNamed && (await references.ticketAt(foldersOf(item, project), { area, number }))
      const read = file && (await readDocument(sources.files, file, id))
      if (!read) return undefined
      return { read, sessions: await sources.links.places.ticketSessions(project.path, file.id).catch(() => []) }
    }
  }
}
export type ChatReferences = ReturnType<typeof chatReferences>
