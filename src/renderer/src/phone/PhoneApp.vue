<script setup lang="ts">
/** Remote Control auf dem Handy: der gewählte Reiter, daneben oder darüber das Geöffnete, unten die Navigation. */
import { computed, ref, useTemplateRef, watch } from 'vue'
import { useConnection } from './composables/use-connection'
import { answerKey, useDrafts } from './composables/use-drafts'
import { treeForm, useNewSession } from './composables/use-new-session'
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
import { useTreeStart } from './composables/use-tree-start'
import { createRow, useViewFocus } from './composables/use-view-focus'
import { useWaitingPulls } from './composables/use-waiting-pulls'
import { useWays } from './composables/use-ways'
import { useWide } from './composables/use-wide'
import { forgetPlace, storedPlace, storePlace } from './place-store'
import type { Route } from './route'
import { startProblemText } from './start-choice'
import PhoneFrame from './components/frame/PhoneFrame.vue'
import ScreenNotice from './components/frame/ScreenNotice.vue'
import ScreenView from './components/frame/ScreenView.vue'
import SessionStart from './docks/SessionStart.vue'
import DisconnectedBanner from './views/DisconnectedBanner.vue'
import MindMap from './views/MindMap.vue'
import NewSession from './views/NewSession.vue'
import PairingView from './views/PairingView.vue'
import PhoneLists from './views/PhoneLists.vue'
import PullView from './views/PullView.vue'
import SessionView from './views/SessionView.vue'
import TabBar from './views/TabBar.vue'

const t = useRemoteText()
const { forget, defaults } = providePage()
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
const frame = useTemplateRef('frame')
const settleFocus = useViewFocus(computed(() => frame.value?.panes ?? null))
// Hier statt in der Ansicht: Der Browser bietet den Dialog gleich nach dem Laden an.
const { installed, needsHelp, install } = useInstall()
const { rows, failed, refresh, count, nextAfter, archived } = useSessions()
const pulls = usePulls(() => route.value.tab === 'pulls' && (wide.value || !route.value.pull))
const waitingPulls = useWaitingPulls(pulls.read)
const waiting = computed(() => ({ chats: count.value, pulls: waitingPulls.value }))
const opened = useOpened({ route, rows, pulls: () => pulls.list.value?.rows })
const { session, pull, selected, form, detail, writing, source, inPull } = opened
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
const begin = useTreeStart(start.start, defaults)
const {
  origin,
  show,
  showDraft,
  part,
  closeForm,
  openPull,
  closePull,
  openSession,
  openNext,
  openMap,
  openForm,
  withdraw
} = useWays({
  route,
  trail,
  move,
  go,
  drafts,
  orders: start.drafts,
  rows,
  pulls: computed(() => pulls.list.value?.rows)
})
const { composing, named, problemHere, startingHere, written } = useSheet({ rows, opened, filter, start })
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
    if (tab === 'pulls') go({ tab: 'chats', ...(open && { session: open }) })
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
  <PhoneFrame ref="frame" :wide="wide" :detail="detail" :closed="locked">
    <template #gate><PairingView /></template>
    <template #notice>
      <DisconnectedBanner />
      <ScreenNotice :text="banner" />
    </template>
    <template #list>
      <ScreenView>
        <PhoneLists
          v-model:project="filter"
          :tab="route.tab"
          :notice="notice"
          :sessions="rows"
          :unread="failed"
          @retry="refresh"
          :pulls="pulls"
          :selected="selected"
          :installed="installed"
          :needs-help="needsHelp"
          @go="go"
          @install="install"
        />
        <template #footer>
          <SessionStart
            v-if="composing"
            :key="filter"
            :model-value="written('')"
            :named="named"
            :placeholder="route.tab === 'chats' ? t.newIdea : undefined"
            :starting="startingHere"
            :problem="problemHere"
            @update:model-value="start.drafts.set('', $event)"
            @start="start.start"
          />
        </template>
      </ScreenView>
    </template>
    <template #view>
      <NewSession
        v-if="form !== undefined"
        :key="form"
        :model-value="written(form)"
        :source="source"
        :pull="inPull"
        :named="named"
        :idea="!!route.idea"
        :starting="start.starting.value"
        :problem="problemHere"
        @update:model-value="start.drafts.set(form, $event)"
        @start="start.start"
        @back="closeForm"
        @device="go({ tab: 'device' })"
      />
      <MindMap
        v-else-if="session && route.map"
        :key="session.id"
        :session="session"
        :rows="rows"
        :begin="begin"
        :starting="startingHere"
        :problem="problemHere"
        :model-value="written(treeForm(session.id))"
        @update:model-value="start.drafts.set(treeForm(session!.id), $event)"
        @back="go({ ...origin(), session })"
        @open="openSession"
      />
      <SessionView
        v-else-if="session"
        :key="session.id"
        :session="session"
        :rows="rows"
        :next="nextAfter(session.id)"
        :begin="begin"
        :starting="startingHere"
        :unstarted="problemHere"
        @understood="start.problem.value = undefined"
        @archived="(archived(session!.id), go(origin()))"
        @map="openMap(session)"
        @open="openSession"
        @next="openNext"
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
    </template>
    <template #navigation>
      <TabBar :tab="route.tab" :waiting="waiting" :pulls="device.pulls" @select="go({ tab: $event })" />
    </template>
  </PhoneFrame>
</template>
