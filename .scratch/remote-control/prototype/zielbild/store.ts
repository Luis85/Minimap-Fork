/**
 * Der Zustand des Clickdummys: Beispieldaten, die Lage (Verbindung, Rechte, Fassung) und der Weg durch die Ansichten.
 * Der Weg ist ein Stapel. „Zurück“ nimmt den obersten Eintrag weg; ist nur einer da, führt es nach der Sitemap eine
 * Ebene hoch. Darum kommt man nach einem Querverweis immer dorthin zurück, woher man kam.
 */
import { computed, nextTick, reactive, watch } from 'vue'
import { copyText as writeClipboard } from '../../../../src/renderer/src/phone/clipboard'
import { events, sample, type Agent, type Chat, type Message, type ProjectFact, type Pull, type PullPhase } from './data'
import { viewIds, views, type ViewId } from './map'
import type { Page } from './studio-model'
import type { FirstProject } from './first-project'

export interface Place {
  view: ViewId
  /** Projekt beim Blick in eine verknüpfte Session und auf ihrem Rückweg. */
  context?: string
  id?: string
  /** C8 bleibt am Chat. Auch nach dem Weg zum PR öffnet sich derselbe Teil. */
  panel?: 'actions' | 'report' | 'sitemap' | 'flows' | 'assets' | 'plan' | 'versions'
  basis?: number
  preview?: { page: Page; version: number; flow?: string; readOnly?: boolean; loaded?: boolean; trial?: string; report?: string }
  evidence?: ProjectFact['key']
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
  qr: false,
  unclearSend: false
})

interface MapPosition {
  x: number
  y: number
  k: number
  focus: string
  only: boolean
  layout: string
}

const fresh = () => ({
  ...sample(),
  first: undefined as FirstProject | undefined,
  projectAgents: {} as Record<string, Agent[]>,
  projectPlans: {} as Record<string, Pick<ReturnType<typeof sample>, 'epics' | 'features' | 'tickets'>>,
  paired: true,
  catalog: 'phone' as 'phone' | 'style' | 'system',
  target: undefined as string | undefined,
  deviceName: 'B7K4D2',
  project: 'shop' as string | undefined,
  askProject: false,
  // Wenn gerade kein Projekt freigegeben ist, bleiben diese Daten ihrem Projekt zugeordnet.
  loadedProject: 'shop',
  last: { view: 'C3', id: 'suche' } as Place | undefined,
  defaults: { model: 'Opus', access: 'Erst fragen' },
  search: {} as Record<string, string>,
  questions: {} as Record<string, boolean>,
  positions: {} as Record<string, number>,
  receipts: {} as Record<string, boolean>,
  pullTab: {} as Record<string, string>,
  maps: {} as Record<string, MapPosition>,
  mapView: undefined as MapPosition | undefined,
  future: [] as Place[],
  revision: 0,
  reloadedDraft: undefined as string | undefined,
  createdPull: undefined as string | undefined,
  way: [{ view: 'H1' }] as Place[],
  /** Angefangene Texte je Stelle; sie überstehen jeden Wechsel. */
  drafts: {} as Record<string, string>,
  startOptions: {} as Record<
    string,
    {
      place: string
      access: string
      model: string
      effort: string
      take: { message: boolean; answer: boolean; files: boolean }
    }
  >,
  sharing: {} as Record<string, boolean>,
  inboxTo: {} as Record<string, string>,
  publicPreview: undefined as string | undefined,
  plans: {} as Record<string, { title: string; body: string; tickets: string[]; question: string }>,
  checkingPull: {} as Record<string, boolean>,
  notify: true,
  filter: 'all',
  selectedTickets: [] as string[],
  feedback: {
    messages: [] as Message[],
    title: '',
    body: '',
    issue: undefined as number | undefined,
    unclear: false,
    reviewed: false
  },
  watcherDraft: { id: undefined as string | undefined, event: '', agent: '', prompt: '' },
  mapPick: undefined as string[] | undefined,
  mapFocus: 'suche',
  // Erste Kennung: geöffneter Baum. Weitere Kennungen: Rückwege zu zuvor ganz archivierten Bäumen.
  treeHistory: {} as Record<string, string[]>,
  toast: undefined as string | undefined,
  is: conditions()
})

export const s = reactive(fresh())

export function reset(): void {
  Object.assign(s, fresh(), { revision: s.revision + 1 })
}

// E2 bis E6 ändern dieselbe Projektkonfiguration. Ein Gerät ohne beide Rechte kann sie nur lesen.
export const manageBlock = computed(() => {
  if (s.is.serverMode) return 'Zum Ändern den Rechner mit Fenster verwenden.'
  if (s.is.offline) return 'Getrennt. Änderungen sind erst mit Verbindung möglich.'
  if (!s.is.canStart || !s.is.canApprove) return 'Erlaube am Rechner „Sessions starten“ und „Freigaben und Terminaleingaben“.'
})

/** Eine Ausnahme oder „Alles erlauben“ gehört nur zur Session, in der die Person zugestimmt hat. */
export function startAccess(parent?: Chat) {
  return parent?.access === 'Nur lesen' || s.defaults.access === 'Nur lesen' ? 'Nur lesen' : 'Erst fragen'
}

export const here = computed<Place>(() => s.way.at(-1) ?? { view: 'H1' })

/** Dieselbe Regel für die Leiste, das Sprungziel und beide Richtungen im Verlauf. */
export function areaBlock(view: ViewId) {
  if (view.startsWith('B') && s.is.noBacklog) return 'Das Backlog ist am Rechner ausgeschaltet.'
  if (view.startsWith('I') && (s.is.noInbox || s.is.serverMode)) return 'Die Inbox ist am Rechner nicht verfügbar.'
  if ((view === 'E2' || view === 'E3') && s.is.serverMode) return 'Öffne am Rechner ein Fenster für die Agentenverwaltung.'
}

const alternative = (view: ViewId): ViewId => (view.startsWith('E') ? 'E1' : 'C1')
watch(
  () => [s.is.serverMode, s.is.noInbox, s.is.noBacklog],
  () => {
    const visible = (place: Place) => !areaBlock(place.view)
    const first = s.way[0]?.view
    s.future = s.future.filter(visible)
    const path = s.way.filter(visible)
    if (first && areaBlock(first) && path[0]?.view !== alternative(first)) path.unshift({ view: alternative(first) })
    s.way = path
  }
)

/** Öffnet eine Ansicht über der jetzigen. */
export function go(view: ViewId, id?: string, panel?: Place['panel']): void {
  const reason = areaBlock(view)
  if (reason) return say(reason)
  s.future = []
  const place: Place = id === undefined ? { view } : { view, id }
  if (panel) place.panel = panel
  s.way.push(place)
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
  if (here.value.context && here.value.context !== s.project) loadProject(here.value.context)
}

/** Der Reiter nutzt das letzte verfügbare Projekt. Der Wiedereinstieg in ein Detail ist eine eigene Wahl (131, 150). */
export function openTab(view: ViewId): void {
  s.future = []
  const needsProject = view === 'C1' || view === 'B1' || view === 'I1'
  s.askProject = needsProject && (s.is.noProjects || !s.projects.some((item) => item.id === s.project && item.open))
  if (s.askProject) s.project = undefined
  s.way = [{ view: s.askProject ? 'H1' : view }]
}

function loadProject(id: string): void {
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
    else delete s.maps[previous]
    s.mapView = s.maps[id]
    s.mapFocus = s.mapView?.focus ?? s.treeHistory[id]?.[0] ?? ''
  }
  s.project = id
}

export function chooseProject(id: string): void {
  if (!s.projects.some((p) => p.id === id)) return
  loadProject(id)
  openTab('C1')
  if (s.first?.blank?.project === id) go('C3', s.first.blank.id)
}

/** Springt zu einer Ansicht, wie es ein Link aus der Sitemap tut, mit dem Weg darunter. */
export function jump(view: ViewId, id = views[view].sample): void {
  s.future = []
  if (view[0] === 'Z') {
    leave(view)
    return
  }
  s.paired = true
  const reason = areaBlock(view)
  if (reason) {
    openTab(alternative(view))
    return say(reason)
  }
  const device = view === 'E1' || view === 'F1' || view === 'F2'
  if (s.is.noProjects && !device) return openTab('H1')
  const project = [...s.chats, ...s.pulls, ...s.threads, ...s.watchers].find((item) => item.id === id)?.project
  if (project && project !== s.project) chooseProject(project)
  else if (!project && id && ['B4', 'B6'].includes(view) && id === views[view].sample && s.project !== 'shop') chooseProject('shop')
  if (view !== 'H1' && !device && !s.project) chooseProject('shop')
  const above: Place[] = []
  let up = view === 'C7' && pullOf(id) ? ('B2' as const) : views[view].up
  while (up && up !== 'H1') {
    const parent = (up === 'C3' && chatOf(id)) || (up === 'B2' && pullOf(id)) ? id : views[up].sample
    above.unshift(parent ? { view: up, id: parent } : { view: up })
    up = views[up].up
  }
  s.way = [...above, id === undefined ? { view } : { view, id }]
}

/** Das Ziel am Gerät ruht während eines Chats, beim Start und in der getrennten Rückmeldung (269). */
export const linked = computed(() => {
  if (!s.paired || s.is.noProjects || ['C3', 'C4', 'C8', 'B9', 'F1', 'F2'].includes(here.value.view)) return
  return s.chats.find((chat) => chat.id === s.target)
})

export function openLinked() {
  const target = linked.value
  if (!target || target.archived || !s.projects.some((one) => one.id === target.project && one.open)) return
  if (s.project && target.project !== s.project) {
    here.value.context = s.project
    loadProject(target.project)
  }
  go('C3', target.id)
  here.value.context = target.project
}

export const projectName = (id?: string): string => s.projects.find((one) => one.id === id)?.name ?? ''

/** Der in der Vorschau sichtbare Zielort ist in PR und Inbox identisch. */
export const toSlug = (value: string) =>
  value
    .toLowerCase()
    .replace(/[^a-zäöüß0-9]+/g, '-')
    .replace(/^-|-$/g, '')
export const projectRepo = (id?: string) => 'beispiel/' + (s.first ? toSlug(s.first.name) || 'projekt' : id)
export const visiblePull = (pull: Pull) => !s.is.noBacklog && !pull.planned && !(s.is.noGit && pull.number)

export const inProject = (one: { project: string }): boolean => one.project === s.project

const nodes = computed(() => new Map<string, Chat | Pull>([...s.chats, ...s.pulls].map((item) => [item.id, item])))

/** Die höchste erreichbare Station. Beschädigte Verweise enden spätestens beim ersten Wiedersehen. */
function lineage(id: string) {
  const result: (Chat | Pull)[] = []
  const seen = new Set<string>()
  let current = nodes.value.get(id)
  const project = current?.project
  while (current && current.project === project && !seen.has(current.id)) {
    seen.add(current.id)
    result.push(current)
    current = current.parent ? nodes.value.get(current.parent) : undefined
  }
  return result.reverse()
}

/** Beim Wechsel bleibt von einem ganz archivierten Baum nur die Kennung für die Pfeile in C2 (248). */
export function openTree(id: string) {
  const root = lineage(id)[0]
  if (!root || !s.paired || s.is.noProjects || !inProject(root)) return
  const known = s.treeHistory[root.project] ?? []
  if (known[0] === root.id) return
  if (!isPull(root) && root.archived && !known.includes(root.id) && !chatOf(id)) return
  const archived = known.filter((key) => {
    const one = nodes.value.get(key)
    return key !== root.id && one && !isPull(one) && one.archived && inProject(one)
  })
  s.treeHistory[root.project] = [root.id, ...archived]
}

/** Kein globales Archiv. Die Pfeile erhalten nur die eigenen Rückwege und die sichtbaren Wurzeln in Kartenreihenfolge. */
export function treeOrder(roots: (Chat | Pull)[]) {
  const ids = roots.map((one) => one.id)
  const known = s.project && s.treeHistory[s.project]
  if (!s.paired || s.is.noProjects || !known || known.length < 2) return ids
  const reachable = new Set([...ids, ...known.slice(1)])
  return [...nodes.value.keys()].filter((id) => reachable.has(id))
}

/** Die Simulation zeigt ein Archiv nur innerhalb des zuvor geöffneten Baumes im freigegebenen Projekt (248). */
export function canReadChat(chat: Chat): boolean {
  if (!chat.archived) return true
  const root = s.treeHistory[chat.project]?.[0]
  return !!root && s.paired && !s.is.noProjects && inProject(chat) && lineage(chat.id)[0]?.id === root
}

export function chatOf(id?: string): Chat | undefined {
  if (!id) return
  const item = nodes.value.get(id)
  if (item && !isPull(item) && canReadChat(item)) return item
  return s.first?.blank?.id === id ? s.first.blank : undefined
}
export const pullOf = (id?: string): Pull | undefined => s.pulls.find((pull) => pull.id === id)
/** Vor einem erneuten Versuch erst die Zuordnung prüfen. Ein abgeschlossener PR sperrt keinen neuen (270). */
export const checkingPull = (id?: string) => !!id && !!s.checkingPull['pull:' + id]
export function chatPullAction(chat: Chat): 'create' | 'check' | undefined {
  if (!s.is.canStart || s.is.noBacklog || chat.archived || chat.readOnly || chat.terminal || chat.idea) return
  if (checkingPull(chat.id)) return 'check'
  if (s.is.noGit || folderOf(chat) === 'Hauptordner' || !chat.changedFiles?.length) return
  if (!chat.pull || pullOf(chat.pull)?.phase === 'done') return 'create'
}

export const changeCount = (n: number) => (n === 1 ? '1 geänderte Datei' : n + ' geänderte Dateien')
export const mergeLabel = (pull: Pull): string => 'In ' + pull.base.split(' · ').at(-1) + ' gemergt'
export const pullName = (pull: Pull): string => (pull.number ? `#${pull.number}` : 'lokal')
export const chatOfPull = (id: string): Chat | undefined => s.chats.find((chat) => chat.pull === id && canReadChat(chat))

/** Ein Chat braucht dich, solange seine Frage offen ist. */
export const waitingChats = (project: string): Chat[] =>
  s.chats.filter((chat) => !chat.archived && chat.status === 'needs-you' && chat.project === project)

export const phaseOrder: PullPhase[] = ['needs-you', 'autopilot', 'review', 'open', 'done']

/** Ein Arbeitsstand zählt einmal. Seine dringendste Phase bestimmt die Gruppe, die letzte Aktivität die Reihenfolge. */
export const workItems = computed(() => {
  const items = new Map<string, Pull[]>()
  for (const pull of s.pulls) {
    if (!inProject(pull) || !visiblePull(pull)) continue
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

/** Vor dem Archivieren auch die Arbeit jenseits eines ausgeblendeten PRs prüfen. */
export const belongsToBranch = (chat: Chat, parent: Chat) =>
  chat.project === parent.project && chat.id !== parent.id && lineage(chat.id).some((item) => item.id === parent.id)

/** Nur der zusammenhängende Weg zur gewählten Station ist lesbar. Keine erfundene Abkürzung über fehlende Quellen. */
export function pathTo(id: string): (Chat | Pull)[] {
  const stations = lineage(id)
  const gap = stations.findLastIndex((item) => (isPull(item) ? !visiblePull(item) : !canReadChat(item)))
  return stations.slice(gap + 1)
}

export const isPull = (one: Chat | Pull): one is Pull => 'branch' in one

/** Weitere Quellen am Pfad in Lesereihenfolge. Querverweise ändern den Ursprung nicht und bleiben im Projekt. */
export function referencesFor(stations: (Chat | Pull)[]): Chat[] {
  const links = new Set<Chat>()
  for (const one of stations) {
    if (isPull(one) || !inProject(one)) continue
    for (const id of one.references ?? []) {
      const other = chatOf(id)
      if (other && inProject(other) && !stations.includes(other)) links.add(other)
    }
  }
  return [...links]
}

/** Nur das ausgewählte Beispiel zur Lieferadresse besitzt bereits fachlich ausgearbeitete Tickets. */
export const addressIdea = (chat: Chat) =>
  chat.idea && chat.parent === 'adresse' && chat.references?.length === 1 && chat.references[0] === 'ton'

export const ideaAnswer = (chat?: Chat) => chat?.messages.findLast((one) => one.response === 'question')?.text

export function ideaFor(chat: Chat) {
  const answer = ideaAnswer(chat)
  const address = addressIdea(chat)
  return {
    result: address ? 'Kunden merken eine falsche Hausnummer, bevor sie bezahlen.' : chat.gist,
    decision: answer || 'Noch keine Entscheidung',
    tickets: address
      ? ['Postleitzahl und Straße vergleichen', 'Meldung an der Kasse zeigen']
      : ['Ziel für „' + chat.title + '“ klären', 'Vereinbartes Ergebnis prüfen']
  }
}

/** Eine Antwort des Rechners kommt frühestens beim Wiederverbinden an. */
export function onSync(task: () => void, delay = 2500) {
  const revision = s.revision
  setTimeout(() => {
    if (revision !== s.revision) return
    if (!s.is.offline) return task()
    const stop = watch(
      () => [s.is.offline, s.revision],
      () => {
        if (s.is.offline && revision === s.revision) return
        stop()
        if (revision === s.revision) task()
      }
    )
  }, delay)
}

let toastTimer: ReturnType<typeof setTimeout> | undefined
export function say(text: string): void {
  // Eine Aktion darf zunächst das Ziel wechseln. Ab dem nächsten Wechsel ist die Meldung überholt.
  void nextTick(() => {
    s.toast = text
    clearTimeout(toastTimer)
    toastTimer = setTimeout(() => (s.toast = undefined), 3200)
  })
}

/** Kopieren meldet einen Erfolg erst nach Bestätigung durch den Browser. */
export async function copyText(value: string) {
  say((await writeClipboard(value)) ? 'Kopiert' : 'Markiere den Text und wähle „Kopieren“.')
}

// Pro Chat gilt nur der jüngste Lauf. Ein unbestätigter Text ändert seine Identität nicht.
const running = new WeakMap<Chat, symbol>()
const afterReconnect = new WeakMap<Chat, () => void>()
export function resumeReply(chat: Chat): void {
  const deliver = afterReconnect.get(chat)
  afterReconnect.delete(chat)
  deliver?.()
}
/** Ein unterbrochener Lauf darf später weder eine Antwort noch eine Rückfrage nachreichen. */
export function reply(chat: Chat, text: string, then?: () => void): void {
  chat.status = 'running'
  const turn = Symbol()
  running.set(chat, turn)
  function deliver() {
    if (chat.status !== 'running' || running.get(chat) !== turn || !s.chats.includes(chat) || !s.paired) return
    if (s.is.offline) {
      afterReconnect.set(chat, deliver)
      return
    }
    running.delete(chat)
    chat.messages.push({ from: 'agent', text })
    chat.status = 'ready'
    chat.age = 'gerade eben'
    then?.()
    sendNext(chat)
  }
  setTimeout(deliver, 1400)
}

/** Genau ein Auftrag je beendetem Lauf. Eine offene Entscheidung hat Vorrang. */
export function sendNext(chat: Chat): void {
  if (chat.status !== 'ready' || chat.request || !s.paired || !s.chats.includes(chat)) return
  const text = chat.queued?.shift()
  if (!text) return
  chat.messages.push({ from: 'me', text })
  reply(chat, 'Danke für die Ergänzung. Ich berücksichtige sie.')
}

/** C3 und das Feld am unteren Rand stellen denselben Text genau einmal zu. */
export function postChat(one: Chat, text: string) {
  if (one.status === 'running' && !s.is.offline) {
    one.queued = [...(one.queued ?? []), text]
    return
  }
  const message: Message = { from: 'me', text }
  if (s.is.offline) message.pending = true
  one.messages.push(message)
  if (message.pending) return
  if (s.first && (one.messages.some((entry) => entry.evidence === 'idea') || s.first.revisions.at(-1)?.chat === one.id)) {
    one.messages.push({ from: 'agent', text: 'Im Gespräch festgehalten. Der bestätigte Stand bleibt erhalten.' })
    return
  }
  reply(one, 'Ist notiert. Ich baue es ein und melde mich mit dem Ergebnis.')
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
  watch(here, ({ view, id }) => history.replaceState(null, '', s.first ? '#Start' : `#${view}${id ? `=${id}` : ''}`), {
    deep: true
  })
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
  if (target.context && target.context !== s.project) loadProject(target.context)
  if (here.value.view === 'H1') s.way = [target]
  else s.way.push(target)
}

/** Nur ein erreichbares Detail darf am Haus wieder angeboten werden (131). */
export function targetOf({ view, id }: Place) {
  if (view === 'C3') return chatOf(id)
  if (areaBlock(view)) return
  if (view === 'I2') return s.threads.find((one) => one.id === id)
  if (view === 'B2') {
    const pull = pullOf(id)
    if (pull && visiblePull(pull)) return pull
  }
  return undefined
}

watch(here, (place) => {
  s.toast = undefined
  if (place.view === 'C3') {
    const chat = chatOf(place.id)
    if (!chat || chat.archived) return
    openTree(chat.id)
  }
  if (targetOf(place)) s.last = place
})

export function folderOf(chat: Chat): string {
  const pull = pullOf(chat.pull)
  return chat.worktree ?? (pull?.number ? pull.branch.split('/').at(-1) : undefined) ?? 'Hauptordner'
}

/** Auch ein alter Direktlink endet in einem verständlichen Zustand mit Rückweg. */
export const missing = computed(() => {
  const { view, id } = here.value
  if (areaBlock(view)) return true
  switch (view) {
    case 'C3':
    case 'I2':
    case 'B2':
      return !targetOf(here.value)
    case 'B8':
    case 'B9': {
      const pull = pullOf(id)
      return !pull || !visiblePull(pull) || !inProject(pull) || (view === 'B9' && !pull.studio)
    }
    case 'C5':
      return !chatOf(id) || !!chatOf(id)?.archived
    case 'C8':
      return !chatOf(id)
    case 'C6':
      return !chatOf(id) && !(id && targetOf({ view: 'B2', id }))
    case 'C7':
      return s.is.noBacklog || !!chatOf(id)?.archived || (!chatOf(id) && !(id && targetOf({ view: 'B2', id })))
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
