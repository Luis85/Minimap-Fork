/**
 * Der Zustand des Clickdummys: Beispieldaten, die Lage (Verbindung, Rechte, Fassung) und der Weg durch die Ansichten.
 * Der Weg ist ein Stapel. „Zurück“ nimmt den obersten Eintrag weg; ist nur einer da, führt es nach der Sitemap eine
 * Ebene hoch. Darum kommt man nach einem Querverweis immer dorthin zurück, woher man kam.
 */
import { computed, reactive, watch } from 'vue'
import { events, sample, type Agent, type Chat, type Message, type Pull, type PullPhase } from './data'
import { viewIds, views, type ViewId } from './map'

export interface Place {
  view: ViewId
  id?: string
}

/** Was dem Handy gerade fehlt oder zustößt; im Menü „Prototyp“ schaltbar. */
const conditions = () => ({
  offline: false,
  noProjects: false,
  refuseOpen: false,
  canStart: true,
  canApprove: true,
  newVersion: false,
  noGit: false,
  noInbox: false,
  noBacklog: false,
  serverMode: false,
  noGitHubAccount: false,
  changedBase: false,
  unclearSend: false
})

interface MapPosition {
  x: number
  y: number
  k: number
  focus: string
  only: boolean
}

const fresh = () => ({
  ...sample(),
  projectAgents: {} as Record<string, Agent[]>,
  projectPlans: {} as Record<string, Pick<ReturnType<typeof sample>, 'epics' | 'features' | 'tickets'>>,
  paired: true,
  deviceName: 'B7K4D2',
  project: 'shop' as string | undefined,
  // Wenn gerade kein Projekt freigegeben ist, bleiben diese Daten ihrem Projekt zugeordnet.
  loadedProject: 'shop',
  last: { view: 'C3', id: 'suche' } as Place | undefined,
  defaults: { model: 'Opus', access: 'Erst fragen' },
  search: {} as Record<string, string>,
  questions: {} as Record<string, boolean>,
  positions: {} as Record<string, number>,
  pullTab: {} as Record<string, string>,
  maps: {} as Record<string, MapPosition>,
  mapView: undefined as MapPosition | undefined,
  future: [] as Place[],
  revision: 0,
  way: [{ view: 'H1' }] as Place[],
  /** Angefangene Texte je Stelle; sie überstehen jeden Wechsel. */
  drafts: {} as Record<string, string>,
  sharing: {} as Record<string, boolean>,
  checkingPull: {} as Record<string, boolean>,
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
  Object.assign(s, fresh(), { revision: s.revision + 1 })
}

export const here = computed<Place>(() => s.way.at(-1) ?? { view: 'H1' })

/** Öffnet eine Ansicht über der jetzigen. */
export function go(view: ViewId, id?: string): void {
  s.future = []
  s.way.push(id === undefined ? { view } : { view, id })
}

/** Ersetzt die jetzige: für das Ende eines Ablaufs, zu dem „Zurück“ nicht mehr führen soll. */
export function swap(view: ViewId, id?: string): void {
  s.way.pop()
  go(view, id)
}

export function back(): void {
  const { view } = here.value
  const menu = document.querySelector<HTMLElement>('[popover]:popover-open')
  if (menu) return menu.hidePopover()
  if (view === 'H1' || view.startsWith('Z')) return
  s.future.push(here.value)
  if (s.way.length > 1) s.way.pop()
  else s.way = [{ view: views[view].up ?? 'H1' }]
}

/** Ein Reiter öffnet immer seine Liste, nie das zuletzt Geöffnete. */
export function openTab(view: ViewId): void {
  s.future = []
  s.way = [{ view }]
}

export function chooseProject(id: string): void {
  const project = s.projects.find((one) => one.id === id)
  if (!project) return
  project.open = true
  if (s.loadedProject !== id) {
    const previous = s.loadedProject
    s.loadedProject = id
    s.projectAgents[previous] = s.agents
    s.projectPlans[previous] = { epics: s.epics, features: s.features, tickets: s.tickets }
    Object.assign(s, s.projectPlans[id] ?? { epics: [], features: [], tickets: [] })
    s.agents = s.projectAgents[id] ?? sample().agents
    s.watcherDraft = { id: undefined, event: '', agent: '', prompt: '' }
    s.selectedTickets = []
    s.filter = 'all'
    s.mapPick = undefined
    if (s.mapView) s.maps[previous] = s.mapView
    s.mapView = s.maps[id]
    s.mapFocus = s.mapView?.focus ?? ''
  }
  s.project = id
  openTab('C1')
}

/** Springt zu einer Ansicht, wie es ein Link aus der Sitemap tut, mit dem Weg darunter. */
export function jump(view: ViewId, id = views[view].sample): void {
  s.future = []
  if (view[0] === 'Z') {
    leave(view)
    return
  }
  s.paired = true
  if (s.is.noProjects) return openTab('H1')
  const project = [...s.chats, ...s.pulls, ...s.threads, ...s.watchers].find((item) => item.id === id)?.project
  if (project && project !== s.project) chooseProject(project)
  else if (!project && id && ['B4', 'B6'].includes(view) && id === views[view].sample && s.project !== 'shop') chooseProject('shop')
  if (view !== 'H1' && !s.project) chooseProject('shop')
  const above: Place[] = []
  let up = view === 'C7' && pullOf(id) ? ('B2' as const) : views[view].up
  while (up && up !== 'H1') {
    const parent = (up === 'C3' && chatOf(id)) || (up === 'B2' && pullOf(id)) ? id : views[up].sample
    above.unshift(parent ? { view: up, id: parent } : { view: up })
    up = views[up].up
  }
  s.way = [...above, id === undefined ? { view } : { view, id }]
}

export const projectName = (id?: string): string => s.projects.find((one) => one.id === id)?.name ?? ''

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
    if (!inProject(pull) || pull.planned || (s.is.noGit && pull.number)) continue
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

/** Kopieren meldet einen Erfolg erst nach Bestätigung durch den Browser. */
export async function copyText(value: string) {
  try {
    await navigator.clipboard.writeText(value)
    say('Kopiert')
  } catch {
    say('Markiere den Text und wähle „Kopieren“.')
  }
}

/** Ein unterbrochener Lauf darf später weder eine Antwort noch eine Rückfrage nachreichen. */
export function reply(chat: Chat, text: string, then?: () => void): void {
  chat.status = 'running'
  const previous = chat.messages.at(-1)
  setTimeout(() => {
    if (chat.status !== 'running' || chat.messages.at(-1) !== previous || !s.chats.includes(chat)) return
    chat.messages.push({ from: 'agent', text })
    chat.status = 'ready'
    chat.age = 'gerade eben'
    then?.()
    const queued = chat.queued?.shift()
    if (queued && !chat.request) {
      chat.messages.push({ from: 'me', text: queued })
      reply(chat, 'Danke für die Ergänzung. Ich berücksichtige sie.')
    } else if (queued) chat.queued?.unshift(queued)
  }, 1400)
}

let made = 0
export const newId = (kind: string): string => `${kind}-neu-${(made += 1)}`

/** Der Hash nennt die Ansicht (`#C3`, `#C3=suche`), damit sich jede Stelle verlinken lässt. */
export function followHash(): void {
  const read = () => {
    const [view = '', id] = location.hash.slice(1).split('=')
    const known = viewIds.find((one) => one === view)
    if (known && (here.value.view !== known || (id !== undefined && here.value.id !== id))) jump(known, id)
  }
  read()
  addEventListener('hashchange', read)
  watch(here, ({ view, id }) => history.replaceState(null, '', `#${view}${id ? `=${id}` : ''}`), { deep: true })
}

/** Eine Kopplung endet ohne alte Entwürfe, Verlauf des Geräts oder Sprungziel. */
export function leave(view: ViewId): void {
  reset()
  s.paired = false
  s.last = undefined
  s.project = undefined
  openTab(view)
}

export function forward(): void {
  const target = s.future.pop()
  if (!target) return
  if (here.value.view === 'H1') s.way = [target]
  else s.way.push(target)
}

/** Nur ein erreichbares Detail darf am Haus wieder angeboten werden (131). */
export function targetOf({ view, id }: Place) {
  if (view === 'C3') return chatOf(id)
  if (view === 'I2' && !s.is.noInbox && !s.is.serverMode) return s.threads.find((one) => one.id === id)
  if (view === 'B2' && !s.is.noBacklog) {
    const pull = pullOf(id)
    if (pull && !pull.planned && !(s.is.noGit && pull.number)) return pull
  }
  return undefined
}

watch(here, (place) => {
  if (targetOf(place)) s.last = place
})

export function folderOf(chat: Chat): string {
  const pull = pullOf(chat.pull)
  return chat.worktree ?? (pull?.number ? pull.branch.split('/').at(-1) : undefined) ?? 'Hauptordner'
}

/** Auch ein alter Direktlink endet in einem verständlichen Zustand mit Rückweg. */
export const missing = computed(() => {
  const { view, id } = here.value
  switch (view) {
    case 'C3':
    case 'I2':
    case 'B2':
      return !targetOf(here.value)
    case 'C5':
    case 'C8':
      return !chatOf(id)
    case 'C6':
    case 'C7':
      return !chatOf(id) && !pullOf(id)
    case 'B4':
      return ![...s.features, ...s.epics].some((item) => item.id === id)
    case 'B6':
      return !s.tickets.some((item) => item.id === id)
    case 'B7':
      return !!id && !pullOf(id)?.planned
    case 'E3':
      return !s.agents.some((item) => item.id === id)
    case 'E6':
      return !!id && !s.watchers.some((item) => item.id === id) && !events.some((event) => !event.locked && event.id === id)
    default:
      return false
  }
})
