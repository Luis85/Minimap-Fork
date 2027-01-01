/**
 * Die Inbox auf dem Handy (remote-control/80): die Unterhaltungen der offenen Projekte, jede einmal, auch wenn mehrere
 * Arbeitskopien eines Projekts offen sind; sie teilen sich eine Inbox. Der Kern kennt nur die Fähigkeit `inbox-chats`.
 */
import type { AbsolutePath } from '../../shared/brands'
import { inboxRow, type RemoteInboxAnswer, type RemoteInboxDone } from '../../shared/remote/inbox'
import { shortMemory } from '../../shared/util/short-memory'
import type { RemoteInbox } from '../ports/remote-control'
import type { projectIds } from './phone-ids'
import type { InboxChats } from './sources'
import type { remoteSessions } from './visible-sessions'

interface InboxParts {
  source: () => InboxChats | undefined
  remote: Pick<ReturnType<typeof remoteSessions>, 'openProjects' | 'isOpen'>
  projects: Pick<ReturnType<typeof projectIds>, 'idOf' | 'projectOf'>
  /** Ob die Freigabe noch läuft. */
  current: () => boolean
  now: () => number
}
type Listed = Awaited<ReturnType<InboxChats['list']>>

const unavailable = { reason: 'unavailable' } as const
/** Mehrere Seiten des Handys fragen kurz nacheinander nach derselben Liste. */
const FRESH_MS = 3_000

/** Die Adressen im Projekt dieses Ordners, `open` ohne die deaktivierten; `undefined`: Die Inbox ließ sich nicht lesen. */
export const agentsOfProject = (source: () => InboxChats | undefined) => async (root: AbsolutePath) => {
  const listed = await source()
    ?.list({ root })
    .catch(() => unavailable)
  if (!listed || 'reason' in listed) return undefined
  const { contacts, resting = [] } = listed.value
  const addresses = (of: typeof contacts) => new Set(of.map(({ address }) => address))
  return { open: addresses(contacts), all: addresses([...contacts, ...resting]) }
}

export function remoteInbox({ source, remote, projects, current, now }: InboxParts): RemoteInbox {
  /** In welchem Projekt eine Unterhaltung liegt, die das Handy kennt. */
  const targets = new Map<string, { path: AbsolutePath; name: string }>()
  const readAfresh = () => shortMemory<Listed>(() => FRESH_MS, now)
  let memory = readAfresh()

  const targetOf = (id: string) => {
    const target = targets.get(id)
    return target && current() && remote.isOpen(target.path) ? target : undefined
  }

  function readProjects(offer: InboxChats, search?: { project: string; term: string }) {
    return Promise.all(
      remote
        .openProjects()
        .filter((p) => !search || projects.idOf(p.path) === search.project)
        .map(async ({ path, name }) => ({
          path,
          name,
          listed: search
            ? await offer.list({ root: path, search: search.term }).catch(() => unavailable)
            : await memory(path, () => offer.list({ root: path }).catch(() => unavailable))
        }))
    )
  }
  async function list(search?: { project: string; term: string }): ReturnType<RemoteInbox['list']> {
    const offer = source()
    if (!offer || !current()) return { rows: [], projects: [] }
    const read = await readProjects(offer, search)
    if (!current()) return { rows: [], projects: [] }
    return combine(read)
  }

  function combine(read: Awaited<ReturnType<typeof readProjects>>) {
    const answer: Awaited<ReturnType<RemoteInbox['list']>> = { rows: [], projects: [] }
    const seen = new Map<string, (typeof answer.projects)[number]>()
    for (const { path, name, listed } of read) {
      const id = projects.idOf(path)
      if (id === undefined || !remote.isOpen(path)) continue
      if ('reason' in listed) {
        answer.projects.push({ id, name })
        continue
      }
      const { inbox, rows, contacts, resting } = listed.value
      const same = seen.get(inbox)
      if (same) {
        same.copies = [...(same.copies ?? []), id]
        continue
      }
      const enhanced = listed.value.agentChats
      const project = { id, name, contacts, ...(resting && { resting }), ...(enhanced && { agentChats: enhanced }) }
      seen.set(inbox, project)
      answer.projects.push(project)
      const projectId = enhanced ? id : undefined
      for (const row of rows) {
        targets.set(row.id, { path, name })
        answer.rows.push(inboxRow(row, name, now(), projectId))
      }
    }
    return answer
  }

  /** Das Projekt einer Unterhaltung. Ging die Arbeitskopie zu, an der sie hing, kann eine andere sie noch zeigen. */
  async function find(id: string) {
    const known = targetOf(id)
    if (known) return known
    await list()
    return targetOf(id)
  }

  return {
    available: () => current() && !!source(),
    list,
    async read(id): Promise<RemoteInboxAnswer | undefined> {
      const target = await find(id)
      const answer =
        target &&
        (await source()
          ?.read({ root: target.path, id })
          .catch(() => unavailable))
      if (!answer || !targetOf(id)) return
      if ('reason' in answer) return answer.reason === 'missing' ? undefined : unavailable
      const { glance, messages, ...rest } = answer.value
      return {
        ...rest,
        row: inboxRow(glance, target.name, now()),
        messages: messages.map(({ at, ...message }) => ({ ...message, agoMs: Math.max(0, now() - at) }))
      }
    },
    async act({ request, project, move }, authorized): Promise<RemoteInboxDone> {
      const path =
        move.kind === 'begin'
          ? project === undefined
            ? undefined
            : projects.projectOf(project)?.path
          : (await find(move.chat))?.path
      const offer = source()
      // Das Suchen dauert: Recht und Projekt müssen danach noch gelten.
      if (!path || !authorized() || !remote.isOpen(path)) return { reason: 'missing' }
      if (!offer) return unavailable
      const done = await offer.act({ root: path, key: request, move }).catch(() => ({ reason: 'uncertain' }) as const)
      memory = readAfresh()
      return 'reason' in done ? { reason: done.reason } : { chat: done.value.chat }
    }
  }
}
