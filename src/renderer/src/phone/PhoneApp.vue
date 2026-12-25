<script setup lang="ts">
/** Remote Control auf dem Handy: der gewählte Reiter, daneben oder darüber das Geöffnete, unten die Navigation. */
import { computed, ref, useTemplateRef, watch } from 'vue'
import { useConnection } from './composables/use-connection'
import { answerKey, useDrafts } from './composables/use-drafts'
import { useHome } from './composables/use-home'
import { useNewSession } from './composables/use-new-session'
import { useOpened } from './composables/use-opened'
import { useRoute } from './composables/use-route'
import { usePageTitle } from './composables/use-page-title'
import { usePulls } from './composables/use-pulls'
import { useInstall } from './composables/use-install'
import { useRemoteText } from './composables/use-remote-text'
import { useSessions } from './composables/use-sessions'
import { startPlace } from './composables/use-images'
import { providePage } from './composables/use-page'
import { useSheet } from './composables/use-sheet'
import { createRow, useViewFocus } from './composables/use-view-focus'
import { useWaitingPulls } from './composables/use-waiting-pulls'
import { useWays } from './composables/use-ways'
import { useWide } from './composables/use-wide'
import { forgetPlace, storedPlace, storePlace } from './place-store'
import type { Route } from './route'
import { startProblemText } from './start-choice'
import SessionStart from './docks/SessionStart.vue'
import DisconnectedBanner from './views/DisconnectedBanner.vue'
import LoadingState from './views/LoadingState.vue'
import NewSession from './views/NewSession.vue'
import NoticeLine from './views/NoticeLine.vue'
import PairingView from './views/PairingView.vue'
import PhoneLists from './views/PhoneLists.vue'
import PullView from './views/PullView.vue'
import SessionView from './views/SessionView.vue'
import TabBar from './views/TabBar.vue'
import ViewHeader from './views/ViewHeader.vue'

const t = useRemoteText()
const { forget } = providePage()
const { paired, pairing, unsaved, device } = useConnection()
// Ohne Zugang gibt es nichts, wohin es zurückginge.
if (!paired.value && !pairing.value) forgetPlace()
const kept = storedPlace()
const {
  route,
  trail,
  go: move,
  reset: startOver
} = useRoute(kept.routes, (before) => {
  // Die Zurück-Geste: Der Fokus geht auf die Zeile, die offen war.
  const over = before.session?.id ?? before.pull?.id
  settle(before.form ? (over ? undefined : createRow) : over)
})
const wide = useWide()
const settleFocus = useViewFocus(useTemplateRef('panes'))
// Hier statt in der Ansicht: Der Browser bietet den Dialog gleich nach dem Laden an.
const { installed, needsHelp, install } = useInstall()
const { rows, failed, refresh, others, counts, nextAfter, cleared } = useSessions()
const { projects, project, chat, choose } = useHome(rows, route)
const pulls = usePulls(() => route.value.tab === 'pulls' && (wide.value || !route.value.pull))
const waitingPulls = useWaitingPulls(pulls.read)
const waiting = computed(() => ({ ...counts.value, pulls: waitingPulls.value }))
const opened = useOpened({ home: chat, route, rows, pulls: () => pulls.list.value?.rows })
const { session, pull, selected, detail, writing, source, inPull } = opened
const locked = computed(() => !paired.value || pairing.value)
/** Was gerade geschah, bis man weitergeht: Das Geöffnete verschwand, oder eine neue Session blieb ohne Verknüpfung. */
const news = ref<string>()
/** Das gewählte Projekt, dasselbe für Sessions und Backlog; es überlebt den Weg ins Geöffnete und zurück. */
const filter = ref('')
const { drafts, draftOf, clearDraft } = useDrafts(kept.drafts)
const start = useNewSession((row, linked) => {
  forget(startPlace(start.form.value))
  // Wer das Formular inzwischen verließ, findet die Session in der Liste.
  if (writing.value === start.form.value) go({ ...origin(), session: row })
  if (!linked) news.value = t.value.pulls.unlinked
}, kept.orders)
const { origin, show, showDraft, part, closeForm, openPull, closePull, openSession, openNext, openForm, withdraw } =
  useWays({
    route,
    trail,
    move,
    go,
    choose,
    drafts,
    orders: start.drafts,
    rows,
    pulls: computed(() => pulls.list.value?.rows)
  })
const { composing, sheet, sheetKey, home, named, problemHere, startingHere, written } = useSheet({
  route,
  rows,
  opened,
  filter,
  projects,
  project,
  start
})
/** Über dem Geöffneten; auf dem Handy ist die Liste dann verdeckt. */
const banner = computed(() => (route.value.tab === 'chat' ? notice.value : detail.value ? news.value : undefined))
const notice = computed(() => {
  if (news.value) return detail.value && route.value.tab !== 'chat' ? undefined : news.value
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
/** Breit steht das Backlog daneben und zeigt den neuen Stand. */
const handed = (): void => void (wide.value && pulls.refresh())
/** Das Geöffnete gibt es nicht mehr. */
function lost(to: Route, text: string): void {
  go(to)
  news.value = text
}
usePageTitle(() => (locked.value ? undefined : t.value.tabs[route.value.tab]))
// Die Erweiterung ging am Rechner aus: Den Bereich gibt es nicht mehr.
watch(
  () => device.value.pulls,
  (offered) => {
    if (offered) return
    pulls.reset()
    const { tab, session: open } = route.value
    if (tab === 'pulls') go({ tab: 'sessions', ...(open && { session: open }) })
  }
)
watch(
  () => ({ routes: trail.value.routes, drafts: [...drafts], orders: [...start.drafts] }),
  (place) => {
    if (paired.value) storePlace(place)
  }
)
watch(paired, (now) => {
  if (now) return
  startOver()
  settle()
  forgetPlace()
  rows.value = undefined
  pulls.reset()
  drafts.clear()
  start.reset()
  forget()
})
</script>

<template>
  <div class="remote">
    <PairingView v-if="locked" />
    <template v-else>
      <DisconnectedBanner />
      <NoticeLine :text="banner" />
      <main ref="panes" class="panes" :class="{ detail, home: route.tab === 'chat' }">
        <PhoneLists
          v-if="route.tab !== 'chat'"
          v-model:project="filter"
          :tab="route.tab"
          :notice="notice"
          :sessions="others"
          :unread="failed"
          @retry="refresh"
          :pulls="pulls"
          :selected="selected"
          :installed="installed"
          :needs-help="needsHelp"
          @go="go"
          @install="install"
        >
          <SessionStart
            v-if="composing"
            :key="filter"
            :model-value="written('')"
            :named="named"
            :starting="startingHere"
            :problem="problemHere"
            @update:model-value="start.drafts.set('', $event)"
            @start="start.start"
          />
        </PhoneLists>
        <NewSession
          v-if="sheet !== undefined"
          :key="sheetKey"
          :model-value="written(sheet)"
          class="view"
          :source="source"
          :pull="inPull"
          :named="named"
          :idea="!!route.idea"
          :home="home"
          :starting="start.starting.value"
          :problem="problemHere"
          @update:model-value="start.drafts.set(sheet, $event)"
          @start="start.start"
          @back="closeForm"
          @project="choose"
          @device="go({ tab: 'device' })"
        />
        <SessionView
          v-else-if="session"
          :key="session.id"
          class="view"
          :session="session"
          :home="home"
          :rows="rows"
          :next="nextAfter(session.id)"
          @cleared="(cleared(session.id), go({ tab: 'chat' }))"
          @open="openSession"
          @next="openNext"
          @project="choose"
          :draft="draftOf(session.id)"
          :delivered="clearDraft"
          :shows-draft="!!route.draft"
          @update:shows-draft="showDraft"
          @update:draft="drafts.set(session.id, $event)"
          :reply="draftOf(answerKey(session.id))"
          @update:reply="drafts.set(answerKey(session!.id), $event)"
          @back="go(origin(), session.id)"
          @device="go({ tab: 'device' })"
          @continue="go({ ...origin(), session, form: true, from: $event })"
          @gone="lost(origin(), t.gone)"
          @pull="(number, known) => openPull(session!.project, number, known)"
        />
        <PullView
          v-else-if="pull"
          :key="pull.id"
          class="view"
          :pull="pull"
          :rows="rows"
          :tab="part"
          @update:tab="show({ part: $event })"
          @open="openSession"
          @session="openForm"
          :model-value="written(pull.id)"
          :starting="startingHere"
          :problem="problemHere"
          @update:model-value="start.drafts.set(pull.id, $event)"
          @start="start.start"
          @device="go({ tab: 'device' })"
          @ci="pulls.noteCi(pull.id, $event)"
          @handed="handed"
          @back="closePull(pull.id)"
          @gone="lost({ tab: 'pulls' }, t.pulls.gone)"
        />
        <article v-else-if="route.tab === 'chat'" class="view">
          <ViewHeader :title="t.tabs.chat" root />
          <div class="scroll"><LoadingState :failed="failed" @retry="refresh" /></div>
        </article>
      </main>
      <TabBar :tab="route.tab" :waiting="waiting" :pulls="device.pulls" @select="go({ tab: $event })" />
    </template>
  </div>
</template>
