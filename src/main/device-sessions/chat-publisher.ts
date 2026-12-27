/**
 * „PR erstellen“ in einem Chat (remote-control/212): ob er es darf, was hineinkäme, und der Auftrag. In den Pull Request
 * kommt nur, was in seinem eigenen Worktree entstand, nie etwas aus dem Hauptordner oder aus einem fremden Gespräch.
 */
import type { SessionId } from '../../shared/brands'
import type { RemoteAbout } from '../../shared/remote/about'
import { WORK_FILES, type RemoteWork, type RemoteWorkDone, type WorkReason } from '../../shared/remote/work'
import { nativeStatus } from '../../shared/sessions/native-session'
import type { RemoteWorks } from '../ports/remote-control'
import type { WorkPublish } from '../ports/work-publish'
import { originsOf, type NativeSessions } from '../sessions'
import { answeredOnce } from './answered-once'
import { publishTitle } from './publish-title'
import type { NativeItem } from './sources'

interface ChatPublisherParts {
  sessions: Pick<NativeSessions, 'relations' | 'claimWriter' | 'gitAllowed'>
  port: WorkPublish | undefined
  /** Der Chat, solange sein Projekt offen ist und die Freigabe läuft. */
  find: (id: string) => NativeItem | undefined
  /** Der Pull Request, zu dem der Chat schon gehört, auch ein gemergter; `undefined`: gerade nicht bekannt. */
  workOf: (id: string) => Promise<RemoteAbout['work']>
  /** Ein Pull Request ist entstanden. */
  created: () => void
}
/** Hier gibt es keinen eigenen Branch, oder es steht schon fest, dass er nichts ändert. */
const UNCOUNTED: readonly WorkReason[] = ['main', 'gone', 'empty']
type Entry = NativeItem['entry']
const idOf = ({ conversation }: Pick<Entry, 'conversation'>): SessionId => conversation.snapshot.sessionId
const atWork = ({ snapshot }: Pick<NativeItem, 'snapshot'>): boolean =>
  ['running', 'needs-you'].includes(nativeStatus(snapshot))

/** Das Gespräch des Chats: woraus er entstand und was aus ihm oder seinen Vorgängern abzweigte. */
function talkOf(entries: readonly Entry[], from: SessionId): Set<SessionId> {
  const ids = new Set([from])
  for (let size = 0; size !== ids.size;) {
    size = ids.size
    for (const entry of entries) {
      const linked = [idOf(entry), ...originsOf(entry).map(({ sessionId }) => sessionId)]
      if (linked.some((id) => ids.has(id))) for (const id of linked) ids.add(id)
    }
  }
  return ids
}

export function chatPublisher({ sessions, port, find, workOf, created }: ChatPublisherParts): RemoteWorks {
  /** Der laufende Auftrag je Chat: Ein zweiter Tipp wartet auf denselben. */
  const running = new Map<SessionId, Promise<RemoteWorkDone>>()
  /** Was hier entstand, bis die Liste es selbst weiß. */
  const numbers = new Map<SessionId, number>()

  /** Warum aus diesem Chat gerade keiner entsteht; ohne Blick auf die Dateien. */
  function refusal(item: NativeItem): WorkReason | undefined {
    const { entry } = item
    if (entry.idea || !port) return 'gone'
    if (entry.cwd === entry.environment) return 'main'
    if (!sessions.gitAllowed(item, true)) return 'rights'
    if (atWork(item)) return 'busy'
    const all = sessions.relations(entry.environment)
    if ('reason' in all) return 'gone'
    const here = all.value.filter(({ cwd, conversation }) => cwd === entry.cwd && conversation.history.length)
    const talk = talkOf(all.value, idOf(entry))
    if (here.some((other) => !talk.has(idOf(other)))) return 'shared'
    return here.some(({ conversation }) => atWork(conversation)) ? 'busy' : undefined
  }

  /** Der offene Pull Request des Chats. Ist der hier entstandene gemergt oder geschlossen, zählt er nicht mehr. */
  async function existing(id: string, session: SessionId): Promise<RemoteWork | undefined> {
    const { pull, state } = (await workOf(id)) ?? {}
    if (pull && !state) return { exists: true, pull, ...(pull.number !== undefined && { number: pull.number }) }
    const number = numbers.get(session)
    if (number === undefined) return undefined
    if (pull?.number !== number) return { exists: true, number }
    numbers.delete(session)
    return undefined
  }

  /** Aus den Änderungen kann gerade kein Pull Request werden; wie viele es sind, sagt das Handy trotzdem. */
  async function withheld(reason: WorkReason, { entry }: NativeItem): Promise<RemoteWork> {
    const total = UNCOUNTED.includes(reason) ? undefined : await port?.count(entry.cwd)
    if (total === 0 && reason !== 'busy') return { reason: 'empty' }
    return { reason, ...(total !== undefined && { total }) }
  }

  async function look(id: string): Promise<RemoteWork> {
    const item = find(id)
    if (!item || !port) return { reason: 'gone' }
    const known = await existing(id, idOf(item.entry))
    if (known) return known
    const refused = refusal(item)
    if (refused) return withheld(refused, item)
    const found = await port.look(item.entry.cwd)
    if ('reason' in found) return withheld(found.reason, item)
    const { files, version } = found.value
    const title = publishTitle(item, undefined, item.entry.cwd.split(/[\\/]/).at(-1) ?? id)
    return { title, files: files.slice(0, WORK_FILES), total: files.length, version }
  }

  async function perform(
    item: NativeItem,
    order: Parameters<RemoteWorks['publish']>[0],
    current: () => boolean
  ): Promise<RemoteWorkDone> {
    const refused = refusal(item)
    if (refused || !port) return { reason: refused ?? 'gone' }
    const { environment, cwd } = item.entry
    // Solange der Auftrag läuft, beginnt in diesem Ordner niemand zu schreiben.
    const lease = await sessions.claimWriter(environment, cwd, { kind: 'git' })
    if ('reason' in lease) return { reason: 'busy' }
    try {
      const { repository, isPublic, title, version } = order
      const allowed = () => current() && !atWork(item) && sessions.gitAllowed(item, true)
      const done = await port.publish(cwd, { repository, isPublic, title, version, allowed })
      if ('reason' in done) return done
      numbers.set(idOf(item.entry), done.value)
      created()
      return { number: done.value }
    } finally {
      lease.value.dispose()
    }
  }

  async function publish(
    order: Parameters<RemoteWorks['publish']>[0],
    authorized: () => boolean
  ): Promise<RemoteWorkDone> {
    const item = find(order.id)
    if (!item || !authorized()) return { reason: 'gone' }
    const id = idOf(item.entry)
    const before = running.get(id)
    if (before) return before
    const work = perform(item, order, () => authorized() && find(order.id) === item).finally(() => running.delete(id))
    running.set(id, work)
    return work
  }

  return { look, publish: answeredOnce(publish) }
}
