/**
 * Was die Handyseite zusammenhält und was jede Ansicht von ihr bekommt (remote-control/76): der Weg, das Geöffnete, die
 * Sessions, das Backlog und der Start neuer Chats. Eine Ansicht holt es sich mit `usePhone`; Rahmen und `PhoneApp.vue`
 * reichen nichts durch.
 */
import { computed, inject, provide, ref, watch, type InjectionKey, type Ref } from 'vue'
import { attach, markGone } from '../mentions-store'
import type { RemoteFeature } from '../../../../shared/remote/pulls'
import { featureRow } from '../pulls/feature-tree'
import { forgetPlace, storedPlace, storePlace } from '../place-store'
import { forgetBacklog } from '../pulls-store'
import { home, samePlace, type Route } from '../route'
import type { Beside } from '../sessions/reorder'
import type { ChatTree } from '../sessions/tree'
import { startProblemText } from '../start/start-choice'
import { accessKey, checkKey } from '../checks/check-rows'
import { agentKey, useAgents } from './use-agents'
import { useChecks } from './use-checks'
import { useConnection } from './use-connection'
import { useDrafts } from './use-drafts'
import { useGrants } from './use-grants'
import { useGroups } from './use-groups'
import { startPlace } from './use-images'
import { useInbox } from './use-inbox'
import { useInstall } from './use-install'
import { useLastChat } from './use-last-chat'
import { useLastPlace } from './use-last-place'
import { useNewSession } from './use-new-session'
import { useOpened } from './use-opened'
import { provideOwnView } from './use-own-view'
import { useProjectGate } from './use-project-gate'
import { providePage } from './use-page'
import { provideProjects } from './use-projects'
import { usePageTitle } from './use-page-title'
import { provideOpening } from './use-references'
import { usePulls } from './use-pulls'
import { useRemoteText } from './use-remote-text'
import { useRoute } from './use-route'
import { useSessions } from './use-sessions'
import { useSight } from './use-sight'
import { useSheet } from './use-sheet'
import { useTarget } from './use-target'
import { storedStart, storeStart } from '../start-store'
import { useTreeStart } from './use-tree-start'
import { createRow, useViewFocus } from './use-view-focus'
import { useWaitingPulls } from './use-waiting-pulls'
import { useWays } from './use-ways'
import { useWide } from './use-wide'

type Over = Parameters<typeof useRoute>[2]

/** Die Zeile, aus der das Geöffnete aufging; das Oberste gilt. */
function openedRow({
  spot,
  ticket,
  pageFrom,
  page,
  session,
  pull,
  feature,
  inbox,
  agent,
  grant,
  check,
  access
}: Route): string | undefined {
  const above = [
    spot,
    ticket,
    pageFrom,
    page?.id,
    session?.id,
    // Ein eigener Check liegt über seinem Pull Request.
    check && checkKey(check),
    pull?.id,
    feature && featureRow(feature),
    inbox?.id,
    grant?.request.id,
    access && accessKey(access)
  ]
  return above.find((row) => row !== undefined) ?? (agent && agentKey(agent))
}

function createPhone(panes: Readonly<Ref<HTMLElement | null>>, over: Over) {
  const t = useRemoteText()
  const { forget, defaults, mentions } = providePage()
  const { paired, pairing, unsaved, device } = useConnection()
  // Ohne Zugang gibt es nichts, wohin es zurückginge.
  if (!paired.value && !pairing.value) {
    forgetPlace()
    forgetBacklog()
    storeStart()
  }
  const kept = storedPlace()
  for (const [place, held] of kept.mentions) mentions.set(place, held)
  const {
    route,
    trail,
    go: move,
    reopen,
    reset: startOver,
    wayBack,
    wayForward,
    reading
  } = useRoute(
    // Ohne den Weg stünde der Text einer Idee unter der Liste und begänne einen Chat im Ordner aus den Einstellungen.
    kept.routes.length || !storedStart()?.idea ? kept.routes : [{ tab: 'pulls', form: true, idea: true }],
    (before) => {
      // Das Blatt, das Menü und ein Bild über einer Session geben ihn selbst zurück (`ContextMeter.vue`, `MenuButton.vue`, `SentImage.vue`).
      if ((before.about && !before.page) || before.menu || before.picture) return
      // Die Zurück-Geste: Der Fokus geht auf die Zeile, die offen war.
      const over = openedRow(before)
      settle(before.form ? (over ? undefined : createRow) : over)
    },
    over
  )
  const wide = useWide()
  const { telling } = useSight(route)
  const settleFocus = useViewFocus(panes)
  // Hier statt in der Ansicht: Der Browser bietet den Dialog gleich nach dem Laden an.
  const { installed, needsHelp, install } = useInstall()
  const listed = useSessions()
  const { rows, failed, refresh, count, nextAfter, archived, groups: list } = listed
  /** Ob das Haus einen Pull Request als letzte Stelle zeigt; `useLastPlace` braucht dafür selbst das Backlog. */
  const homePulls = ref(false)
  const pullsSeen = (): boolean => route.value.tab === 'pulls' && (wide.value || !route.value.pull)
  const pulls = usePulls(() => (route.value.tab === 'home' ? homePulls.value : pullsSeen()), pullsSeen)
  const waitingPulls = useWaitingPulls(pulls.read)
  const inbox = useInbox(
    () => route.value.tab === 'chats' || (route.value.tab === 'inbox' && (wide.value || !route.value.inbox))
  )
  const agents = useAgents(() => !!route.value.agents)
  const checks = useChecks(() => route.value)
  const grants = useGrants(() => route.value.grant)
  const waiting = computed(() => ({
    chats: inbox.showingAgents.value ? inbox.unread.value : count.value + grants.items.value.length,
    inbox: inbox.count.value,
    pulls: waitingPulls.value
  }))
  const opened = useOpened({
    route,
    rows,
    pulls: () => pulls.list.value?.rows,
    features: () => pulls.list.value?.features,
    letters: inbox.rows
  })
  const { detail, writing } = opened
  const locked = computed(() => !paired.value || pairing.value)
  /** Was gerade geschah, bis man weitergeht: Das Geöffnete verschwand, oder eine neue Session blieb ohne Verknüpfung. */
  const news = ref<string>()
  const projects = provideProjects({
    outdated: (name) => !!rows.value?.some(({ project, closed }) => closed && project === name),
    renew() {
      for (const other of [pulls, inbox, agents, checks]) void other.refresh()
      return listed.renew()
    }
  })
  const { drafts, draftOf, clearDraft } = useDrafts(kept.drafts)
  const start = useNewSession(
    (row, linked, sentFrom) => {
      for (const place of [startPlace(start.form.value), ...sentFrom]) forget(place)
      // Wer das Formular inzwischen verließ, findet die Session in der Liste.
      if (writing.value === start.form.value) go({ ...origin(), session: row })
      if (!linked) news.value = t.value.pulls.unlinked
    },
    kept,
    (places, missing) => markGone(mentions, places, missing),
    () => (route.value.idea ? projects.name.value : undefined),
    () => defaults.defaults.value
  )
  if (paired.value) void start.resume()
  const begin = useTreeStart(start.start, defaults)
  const {
    origin,
    show,
    showDraft,
    showAbout,
    showMenu,
    part,
    closeForm,
    openPull,
    closePull,
    openSession,
    openAside,
    closeSession,
    openNext,
    openMap,
    activate,
    closeMap,
    suggestStart,
    openInbox,
    ofChecks,
    openAgents,
    openAgent,
    openPages,
    openPage,
    closePage,
    openTicket,
    closeTicket,
    openLink,
    openReference,
    closeLink,
    openPicture,
    closePicture,
    withdraw
  } = useWays({
    route,
    trail,
    move,
    go,
    drafts,
    orders: start.drafts,
    rows,
    pulls: computed(() => pulls.list.value?.rows),
    letters: inbox.rows
  })
  const { last, resume, needsPulls } = useLastPlace({
    opened,
    rows,
    pulls: () => pulls.list.value?.rows,
    letters: inbox.rows,
    projects,
    go
  })
  const target = useTarget({ route, opened, rows, openAside })
  watch(needsPulls, (needed) => (homePulls.value = needed), { immediate: true })
  const { composing, named, problemHere, startingHere, startingElsewhere, unattachedHere, written } = useSheet({
    rows,
    opened,
    project: projects.name,
    start
  })
  /** Über dem Geöffneten; auf dem Handy ist die Liste dann verdeckt. */
  const banner = computed(() => (detail.value ? news.value : undefined))
  const notice = computed(() => {
    if (news.value) return detail.value ? undefined : news.value
    if (start.problem.value && !problemHere.value) return startProblemText(start.problem.value, t.value)
    return unsaved.value ? t.value.unsaved : undefined
  })

  /** `from`: die Kennung der Zeile, zu der es zurückgeht. */
  function go(next: Route, from?: string, over = false): void {
    // Im Formular steht der Grund schon; endet der Start erst danach, sagt ihn die Liste.
    if (problemHere.value) start.problem.value = undefined
    move(next, over)
    settle(from)
  }
  function settle(from?: string): void {
    news.value = undefined
    withdraw()
    void settleFocus(from)
  }
  async function favor(tree: ChatTree): Promise<void> {
    if (!(await listed.favor(tree))) news.value = t.value.chats.unsaved
  }
  async function arrange(id: string, place: Beside): Promise<void> {
    if (!(await listed.move(id, place))) news.value = t.value.chats.unmoved
  }
  /** Ein neuer Chat zu diesem Feature: Es hängt an seiner Nachricht. */
  function beginAt({ id, title, project }: RemoteFeature): void {
    const at = projects.open.value.find(({ name }) => name === project)
    if (at) attach(mentions, startPlace(''), { project: at.id }, { kind: 'feature', id, title })
    go({ ...origin(), form: true })
  }
  const groups = useGroups({ list, refresh, refused: (reason) => (news.value = t.value.groups.reason[reason]) })
  /** Breit steht das Backlog daneben und zeigt den neuen Stand. */
  const handed = (): void => void (wide.value && pulls.refresh())
  /** Das Geöffnete gibt es nicht mehr. */
  function lost(to: Route, text: string): void {
    go(to)
    news.value = text
  }
  // Die sichtbare Ebene entscheidet, kein Zeitfenster für einen Doppeltipp.
  const chatTab = computed(() => {
    if (!inbox.projects.value.length) return undefined
    const agents = inbox.showingAgents.value
    const overview = route.value.tab === 'chats' && !detail.value && !inbox.toDirectory.value
    return { agents, overview }
  })
  const lastChat = useLastChat({ route, rows, project: projects.name, reading })
  const { toTab } = useProjectGate({
    ...{ route, opened, rows, projects, go, chat: lastChat },
    chatTab() {
      const state = chatTab.value
      if (!state) return false
      if (state.overview) inbox.byAgent.value = !state.agents
      else {
        inbox.toDirectory.value?.()
        go({ tab: 'chats' })
      }
      return true
    },
    reopen({ session, place }) {
      reopen({ tab: 'chats' }, { tab: 'chats', session }, place)
      settle()
    },
    refuse() {
      // Wer schon dort ist, behält den Weg nach vorn.
      if (!samePlace(route.value, home())) go(home())
      // Gibt es nichts zu wählen oder geht das gewählte gerade auf, sagt das schon das Haus.
      const { open, closed, opening } = projects
      if (!opening.value && open.value.length + closed.value.length) news.value = t.value.projects.pickFirst
    }
  })
  usePageTitle(() => (locked.value ? undefined : t.value.tabs[route.value.tab]))
  // Die Erweiterung ging am Rechner aus: Den Bereich gibt es nicht mehr.
  watch(
    () => device.value.pulls,
    (offered) => {
      if (offered) return
      pulls.reset()
      const { tab, session: open } = route.value
      if (tab === 'pulls') go({ tab: 'chats', ...(open && { session: open }) })
    }
  )
  watch(
    () => device.value.inbox,
    (offered) => {
      if (offered) return
      inbox.reset()
      agents.reset()
      const { tab, agents: open } = route.value
      if (tab === 'inbox') go({ tab: 'chats' })
      else if (open) go({ tab: 'device' })
    }
  )
  watch(
    () => ({
      ...{ routes: trail.value.routes, drafts: [...drafts], orders: [...start.drafts] },
      ...{ choices: [...start.choices], mentions: [...mentions] }
    }),
    (place) => {
      if (paired.value) storePlace(place)
    }
  )
  watch(paired, (now) => {
    if (now) return
    startOver()
    lastChat.forget()
    settle()
    forgetPlace()
    rows.value = undefined
    pulls.forget()
    inbox.reset()
    agents.reset()
    checks.reset()
    projects.reset()
    drafts.clear()
    start.reset()
    forget()
  })
  return {
    /** Für den Rahmen: was offen steht und was darüber zu sagen ist. */
    frame: { wide, detail, locked, banner, notice, waiting, wayBack, wayForward, reading },
    /** Für die Ansichten. */
    phone: {
      navigation: {
        route,
        go,
        toTab,
        chatTab,
        lost,
        origin,
        show,
        showDraft,
        showAbout,
        showMenu,
        part,
        closeForm,
        openPull,
        closePull,
        openSession,
        closeSession,
        openNext,
        openMap,
        activate,
        closeMap,
        suggestStart,
        beginAt,
        openInbox,
        ...ofChecks,
        openAgents,
        openAgent,
        openPages,
        openPage,
        closePage,
        openTicket,
        closeTicket,
        openLink,
        openReference,
        closeLink,
        openPicture,
        closePicture,
        toProjects: () => go(home()),
        toSettings: () => go({ tab: 'device' })
      },
      opened,
      /** Das gewählte Projekt, dasselbe für Chats, Inbox, Backlog und Agenten, und was zur Wahl steht. */
      project: projects.name,
      projects,
      /** Womit es am Haus weitergeht. */
      last: { place: last, resume },
      /** Die Session, der das Eingabefeld außerhalb eines Chats gilt. */
      target,
      sessions: { rows, failed, refresh, nextAfter, archived, favor, move: arrange, drafts, draftOf, clearDraft },
      groups,
      backlog: { ...pulls, handed },
      inbox,
      agents,
      checks,
      grants,
      starts: {
        begin,
        start: start.start,
        again: start.again,
        /** Ob die Session des Formulars beginnt, das gerade zu sehen ist, und wie weit sie ist. */
        starting: startingHere,
        /** Der Text eines Starts, dessen Formular gerade nicht zu sehen ist. */
        elsewhere: startingElsewhere,
        cancel: start.cancel,
        stopping: start.stopping,
        progress: start.progress,
        problem: problemHere,
        unattached: unattachedHere,
        /** Was je Formular und Projekt gewählt ist, solange der Text dasteht. */
        choices: start.choices,
        understood() {
          start.problem.value = undefined
          start.refused.value = undefined
        },
        named,
        composing,
        written,
        write: (form: string, text: string) => start.drafts.set(form, text)
      },
      /** Ob ein Agent erfahren darf, welche Session hier offen ist. */
      telling,
      installation: { installed, needsHelp, install }
    }
  }
}

type Phone = ReturnType<typeof createPhone>['phone']
export const phoneKey: InjectionKey<Phone> = Symbol('phone')

/**
 * Einmal, in `PhoneApp.vue`; `panes`: worin der Fokus beim Wechsel der Ansicht landet, `over`: was gerade über ihr liegt. Die
 * Rückgabe gilt dem Rahmen.
 */
export function providePhone(panes: Readonly<Ref<HTMLElement | null>>, over: Over) {
  const { phone, frame } = createPhone(panes, over)
  provide(phoneKey, phone)
  provideOpening(phone.navigation.openReference)
  provideOwnView(phone)
  return { ...frame, phone }
}

/** Für jede Ansicht. */
export function usePhone(): Phone {
  const phone = inject(phoneKey)
  if (!phone) throw new Error('Keine Handyseite: PhoneApp.vue stellt sie bereit.')
  return phone
}
