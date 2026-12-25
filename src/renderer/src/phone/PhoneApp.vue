<script setup lang="ts">
/** Remote Control auf dem Handy: oben die Reiter, darunter links bzw. zuerst der gewählte, daneben oder darüber das Geöffnete. */
import { computed, ref, useTemplateRef, watch } from 'vue'
import { useConnection } from './composables/use-connection'
import { useDrafts } from './composables/use-drafts'
import { useHome } from './composables/use-home'
import { mainForm, useNewSession } from './composables/use-new-session'
import { useOpened } from './composables/use-opened'
import { useRoute } from './composables/use-route'
import { usePageTitle } from './composables/use-page-title'
import { usePulls } from './composables/use-pulls'
import { useInstall } from './composables/use-install'
import { useRemoteText } from './composables/use-remote-text'
import { useSessions } from './composables/use-sessions'
import { createRow, useViewFocus } from './composables/use-view-focus'
import { useVisibleArea } from './composables/use-visible-area'
import { useWaitingPulls } from './composables/use-waiting-pulls'
import { useWays } from './composables/use-ways'
import { useWide } from './composables/use-wide'
import { forgetPlace, storedPlace, storePlace } from './place-store'
import type { Route } from './route'
import { startProblemText } from './start-choice'
import DisconnectedBanner from './views/DisconnectedBanner.vue'
import DeviceView from './views/DeviceView.vue'
import LoadingState from './views/LoadingState.vue'
import NewSession from './views/NewSession.vue'
import NoticeLine from './views/NoticeLine.vue'
import PairingView from './views/PairingView.vue'
import PullList from './views/PullList.vue'
import PullView from './views/PullView.vue'
import SessionList from './views/SessionList.vue'
import SessionView from './views/SessionView.vue'
import TabBar from './views/TabBar.vue'

const t = useRemoteText()
useVisibleArea()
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
const { rows, others, counts, nextAfter } = useSessions()
const { projects, project, chat, choose } = useHome(rows, route)
const home = computed(() => ({ projects: projects.value, project: project.value }))
const pulls = usePulls(() => route.value.tab === 'pulls' && (wide.value || !route.value.pull))
const waitingPulls = useWaitingPulls(() => pulls.list.value?.rows)
const waiting = computed(() => ({ ...counts.value, pulls: waitingPulls.value }))
const { session, pull, selected, form, detail, writing, source, inPull } = useOpened({
  home: chat,
  route,
  rows,
  pulls: () => pulls.list.value?.rows
})
const { origin, show, closeForm, openPull, closePull } = useWays({
  route,
  trail,
  move,
  go,
  pulls: computed(() => pulls.list.value?.rows)
})
const locked = computed(() => !paired.value || pairing.value)
/** Was gerade geschah, bis man weitergeht: Das Geöffnete verschwand, oder eine neue Session blieb ohne Verknüpfung. */
const news = ref<string>()
/** Das gewählte Projekt, dasselbe für Sessions und Backlog; es überlebt den Weg ins Geöffnete und zurück. */
const filter = ref('')
/** Womit „Neue Session“ beginnt: dem gewählten Projekt, sonst dem des Hauptchats. */
const named = computed(() => filter.value || projects.value.find(({ id }) => id === project.value)?.name)
const { drafts, clearDraft } = useDrafts(kept.drafts)
const start = useNewSession((row, linked) => {
  // Wer das Formular inzwischen verließ, findet die Session in der Liste.
  if (writing.value === start.form.value) go({ ...origin(), session: row })
  if (!linked) news.value = t.value.pulls.unlinked
}, kept.orders)
/** Der Grund steht im Formular, zu dem er gehört, sonst über der Liste. */
const problemHere = computed(() => (writing.value === start.form.value ? start.problem.value : undefined))
/** Ob der Reiter „Chat“ den Hauptchat zeigt und nichts, was aus ihm hervorging. */
const atHome = computed(() => route.value.tab === 'chat' && (!session.value || session.value.main !== undefined))
/** Das Formular, das den ganzen Platz bekommt. Bis zur ersten Liste steht nicht fest, ob es den Hauptchat schon gibt. */
const sheet = computed(() => form.value ?? (writing.value === mainForm && rows.value ? mainForm : undefined))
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
  void settleFocus(from)
}
/** Ein Vorschlag für die Nachricht; was schon dasteht, bleibt. */
function suggest(texts: Map<string, string>, id: string, text: string | undefined): void {
  if (text && !texts.get(id)?.trim()) texts.set(id, text)
}
function leave(): void {
  go(origin())
  news.value = t.value.gone
}
function leavePull(): void {
  go({ tab: 'pulls' })
  news.value = t.value.pulls.gone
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
})
</script>

<template>
  <div class="remote">
    <PairingView v-if="locked" />
    <template v-else>
      <TabBar :tab="route.tab" :waiting="waiting" :pulls="device.pulls" @select="go({ tab: $event })" />
      <DisconnectedBanner />
      <NoticeLine :text="banner" />
      <main ref="panes" class="panes" :class="{ detail, home: route.tab === 'chat' }">
        <div v-if="route.tab !== 'chat'" class="master">
          <NoticeLine :text="notice" />
          <SessionList
            v-if="route.tab === 'sessions'"
            v-model:project="filter"
            :rows="others"
            :selected="selected"
            :creating="form === ''"
            @open="go({ tab: 'sessions', session: $event })"
            @create="go({ tab: 'sessions', form: true })"
          />
          <PullList
            v-else-if="route.tab === 'pulls'"
            v-model:project="filter"
            :list="pulls.list.value"
            :failed="pulls.failed.value"
            :selected="selected"
            @open="go({ tab: 'pulls', pull: $event })"
            :syncing="pulls.syncing.value"
            @sync="pulls.sync"
            @retry="pulls.refresh"
          />
          <DeviceView v-else :installed="installed" :needs-help="needsHelp" @install="install" />
        </div>
        <NewSession
          v-if="sheet !== undefined"
          :key="sheet === mainForm ? `${sheet} ${project}` : sheet"
          :model-value="start.drafts.get(sheet) ?? ''"
          class="view"
          :source="source"
          :pull="inPull"
          :named="named"
          :home="sheet === mainForm ? home : undefined"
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
          :home="atHome ? home : undefined"
          :next="nextAfter(session.id)"
          @next="go({ tab: $event.main === undefined ? 'sessions' : 'chat', session: $event })"
          @project="choose"
          :draft="drafts.get(session.id) ?? ''"
          :delivered="clearDraft"
          :shows-draft="!!route.draft"
          @update:shows-draft="show($event ? { draft: true } : {})"
          @update:draft="drafts.set(session.id, $event)"
          @back="go(origin(), session.id)"
          @device="go({ tab: 'device' })"
          @continue="go({ ...origin(), session, form: true, from: $event })"
          @gone="leave"
          @pull="(number, known) => openPull(session!.project, number, known)"
        />
        <PullView
          v-else-if="pull"
          :key="pull.id"
          class="view"
          :pull="pull"
          :rows="rows"
          :tab="route.part ?? 'overview'"
          @update:tab="show({ part: $event })"
          @open="(row, text) => (suggest(drafts, row.id, text), go({ ...origin(), session: row }))"
          @session="(from, text) => (suggest(start.drafts, pull!.id, text), go({ ...origin(), form: true, from }))"
          :model-value="start.drafts.get(pull.id) ?? ''"
          :starting="start.starting.value && start.form.value === pull.id"
          :problem="problemHere"
          @update:model-value="start.drafts.set(pull.id, $event)"
          @start="start.start"
          @device="go({ tab: 'device' })"
          @ci="pulls.noteCi(pull.id, $event)"
          @handed="wide && pulls.refresh()"
          @back="closePull(pull.id)"
          @gone="leavePull"
        />
        <LoadingState v-else-if="route.tab === 'chat'" class="view" />
      </main>
    </template>
  </div>
</template>
