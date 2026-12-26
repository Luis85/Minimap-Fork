/**
 * Der Zustand des Clickdummys: Beispieldaten, die Lage (Verbindung, Rechte, Fassung) und der Weg durch die Ansichten.
 * Der Weg ist ein Stapel. „Zurück“ nimmt den obersten Eintrag weg; ist nur einer da, führt es nach der Sitemap eine
 * Ebene hoch. Darum kommt man nach einem Querverweis immer dorthin zurück, woher man kam.
 */
import { computed, reactive, watch } from 'vue'
import { sample, type Agent, type Chat, type Message, type Pull, type PullPhase } from './data'
import { viewIds, views, type ViewId } from './map'

export interface Place {
  view: ViewId
  id?: string
}

/** Was dem Handy gerade fehlt oder zustößt; im Menü „Prototyp“ schaltbar. */
const conditions = () => ({
  offline: false,
  canStart: true,
  canApprove: true,
  newVersion: false,
  noGit: false,
  serverMode: false,
  noGitHubAccount: false,
  unclearSend: false
})

const fresh = () => ({
  ...sample(),
  projectAgents: {} as Record<string, Agent[]>,
  paired: true,
  deviceName: 'B7K4D2',
  project: 'shop' as string | undefined,
  lastChat: 'suche' as string | undefined,
  way: [{ view: 'H1' }] as Place[],
  /** Angefangene Texte je Stelle; sie überstehen jeden Wechsel. */
  drafts: {} as Record<string, string>,
  sharing: {} as Record<string, boolean>,
  notify: true,
  filter: 'all',
  selectedTickets: [] as string[],
  feedback: { messages: [] as Message[], title: '', body: '', issue: undefined as number | undefined, unclear: false },
  watcherDraft: { id: undefined as string | undefined, event: '', agent: '', prompt: '' },
  mapPick: undefined as string[] | undefined,
  mapFocus: 'suche',
  toast: undefined as string | undefined,
  is: conditions()
})

export const s = reactive(fresh())

export function reset(): void {
  Object.assign(s, fresh())
}

export const here = computed<Place>(() => s.way.at(-1) ?? { view: 'H1' })

/** Öffnet eine Ansicht über der jetzigen. */
export function go(view: ViewId, id?: string): void {
  s.way.push(id === undefined ? { view } : { view, id })
}

/** Ersetzt die jetzige: für das Ende eines Ablaufs, zu dem „Zurück“ nicht mehr führen soll. */
export function swap(view: ViewId, id?: string): void {
  s.way.pop()
  go(view, id)
}

export function back(): void {
  const { view } = here.value
  if (s.way.length > 1) s.way.pop()
  else s.way = [{ view: views[view].up ?? 'H1' }]
}

/** Ein Reiter öffnet immer seine Liste, nie das zuletzt Geöffnete. */
export function openTab(view: ViewId): void {
  s.way = [{ view }]
}

export function chooseProject(id: string): void {
  const project = s.projects.find((one) => one.id === id)
  if (!project) return
  project.open = true
  if (s.project !== id) {
    if (s.project) s.projectAgents[s.project] = s.agents
    s.agents = s.projectAgents[id] ?? sample().agents
    s.watcherDraft = { id: undefined, event: '', agent: '', prompt: '' }
    s.selectedTickets = []
    s.filter = 'all'
    s.mapPick = undefined
  }
  s.project = id
  openTab('C1')
}

/** Springt zu einer Ansicht, wie es ein Link aus der Sitemap tut, mit dem Weg darunter. */
export function jump(view: ViewId, id = views[view].sample): void {
  if (view[0] !== 'Z') s.paired = true
  if (view[0] !== 'Z' && view !== 'H1') s.project ??= 'shop'
  const up = views[view].up
  const above: Place[] = up && up !== 'H1' && view[0] !== 'Z' ? [{ view: up, ...(views[up].sample && { id: views[up].sample }) }] : []
  s.way = [...above, id === undefined ? { view } : { view, id }]
}

export const projectName = (id?: string): string =>
  s.projects.find((one) => one.id === id)?.name ?? ''

export const inProject = (one: { project: string }): boolean => one.project === s.project

export const chatOf = (id?: string): Chat | undefined => s.chats.find((chat) => chat.id === id)
export const pullOf = (id?: string): Pull | undefined => s.pulls.find((pull) => pull.id === id)
export const pullName = (pull: Pull): string => (pull.number ? `#${pull.number}` : 'lokal')
export const chatOfPull = (id: string): Chat | undefined => s.chats.find((chat) => chat.pull === id)

/** Ein Chat braucht dich, solange seine Frage offen ist. */
export const waitingChats = (project: string): Chat[] =>
  s.chats.filter((chat) => chat.status === 'needs-you' && chat.project === project)

export const phaseOrder: PullPhase[] = ['needs-you', 'autopilot', 'review', 'open', 'done']

/** Ein Arbeitsstand zählt einmal. Seine dringendste Phase bestimmt die Gruppe, die letzte Aktivität die Reihenfolge. */
export const workItems = computed(() => {
  const items = new Map<string, Pull[]>()
  for (const pull of s.pulls) {
    if (!inProject(pull) || pull.planned) continue
    const id = pull.workItem?.id ?? pull.id
    const members = items.get(id)
    if (members) members.push(pull)
    else items.set(id, [pull])
  }
  return Array.from(items, ([id, members]) => {
    members.sort((a, b) => b.activity.at - a.activity.at)
    const latest = members[0]!
    const phase = phaseOrder.find((value) => members.some((pull) => pull.phase === value))!
    return { id, members, latest, phase }
  }).sort((a, b) => b.latest.activity.at - a.latest.activity.at)
})

export const counts = computed(() => ({
  C1: waitingChats(s.project ?? '').length,
  I1: s.threads.filter((thread) => inProject(thread) && thread.needsYou).length,
  B1: workItems.value.filter((item) => item.phase === 'needs-you').length
}))

/** Die Stationen vom ersten Chat bis hierher: die Herkunft, nicht die Git-Basis. */
export function pathTo(id: string): (Chat | Pull)[] {
  const stations: (Chat | Pull)[] = []
  let next: Chat | Pull | undefined = chatOf(id) ?? pullOf(id)
  while (next && !stations.includes(next)) {
    stations.unshift(next)
    next = chatOf(next.parent) ?? pullOf(next.parent)
  }
  return stations
}

export const isPull = (one: Chat | Pull): one is Pull => 'branch' in one

let toastTimer: ReturnType<typeof setTimeout> | undefined
export function say(text: string): void {
  s.toast = text
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => (s.toast = undefined), 3200)
}

/** Der Agent antwortet nach kurzer Zeit; ein anderer Auftrag an denselben Chat hebt die Antwort nicht auf. */
export function reply(chat: Chat, text: string, then?: () => void): void {
  chat.status = 'running'
  setTimeout(() => {
    chat.messages.push({ from: 'agent', text })
    if (chat.status === 'running') chat.status = 'ready'
    chat.age = 'gerade eben'
    then?.()
  }, 1400)
}

let made = 0
export const newId = (kind: string): string => `${kind}-neu-${(made += 1)}`

/** Der Hash nennt die Ansicht (`#C3`, `#C3=suche`), damit sich jede Stelle verlinken lässt. */
export function followHash(): void {
  const read = () => {
    const [view = '', id] = decodeURIComponent(location.hash.slice(1)).split('=')
    const known = viewIds.find((one) => one === view)
    if (known && (here.value.view !== known || (id !== undefined && here.value.id !== id))) jump(known, id)
  }
  read()
  addEventListener('hashchange', read)
  watch(here, ({ view, id }) => history.replaceState(null, '', `#${view}${id ? `=${id}` : ''}`), { deep: true })
}
