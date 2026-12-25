<script setup lang="ts">
/** Remote Control auf dem Handy: oben die Reiter, darunter links bzw. zuerst der gewählte, daneben oder darüber das Geöffnete. */
import { computed, ref, useTemplateRef, watch } from 'vue'
import { useConnection } from './composables/use-connection'
import { useDrafts } from './composables/use-drafts'
import { ideaForm, useNewSession } from './composables/use-new-session'
import { useOpened } from './composables/use-opened'
import { useRoute } from './composables/use-route'
import { usePulls } from './composables/use-pulls'
import { useInstall } from './composables/use-install'
import { useRemoteText } from './composables/use-remote-text'
import { useSessions } from './composables/use-sessions'
import { useViewFocus } from './composables/use-view-focus'
import { useWide } from './composables/use-wide'
import { forgetPlace, storedPlace, storePlace } from './place-store'
import type { Route } from './route'
import { startProblemText } from './start-choice'
import DisconnectedBanner from './views/DisconnectedBanner.vue'
import DeviceView from './views/DeviceView.vue'
import IdeaForm from './views/IdeaForm.vue'
import IdeaList from './views/IdeaList.vue'
import NewSession from './views/NewSession.vue'
import NoticeLine from './views/NoticeLine.vue'
import PairingView from './views/PairingView.vue'
import PullList from './views/PullList.vue'
import PullView from './views/PullView.vue'
import SessionList from './views/SessionList.vue'
import SessionView from './views/SessionView.vue'
import TabBar from './views/TabBar.vue'

const t = useRemoteText()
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
  settle(before.form ? undefined : (before.session?.id ?? before.pull?.id))
})
const wide = useWide()
const settleFocus = useViewFocus(useTemplateRef('panes'))
// Hier statt in der Ansicht: Der Browser bietet den Dialog gleich nach dem Laden an.
const { installed, needsHelp, install } = useInstall()
// Über einer Session fragt nur das Formular nichts von selbst: Dann merkt die Liste, dass der Rechner wieder antwortet.
const { rows, ideas, others, counts } = useSessions(() => wide.value || !route.value.session || !!route.value.form)
const pulls = usePulls(() => route.value.tab === 'pulls' && (wide.value || !route.value.pull))
const { session, pull, selected, form, detail, writing, source } = useOpened({
  route,
  rows,
  pulls: () => pulls.list.value?.rows
})
const locked = computed(() => !paired.value || pairing.value)
/** Was gerade geschah, bis man weitergeht: Das Geöffnete verschwand, oder eine neue Session blieb ohne Verknüpfung. */
const news = ref<string>()
/** Das gewählte Projekt im Backlog; es überlebt den Weg in einen Pull Request und zurück. */
const backlog = ref('')
const { drafts, clearDraft } = useDrafts(kept.drafts)
const start = useNewSession((row, linked) => {
  // Wer das Formular inzwischen verließ, findet die Session in der Liste.
  if (writing.value === start.form.value) go({ ...origin(), session: row })
  if (!linked) news.value = t.value.pulls.unlinked
}, kept.orders)
/** Der Grund steht im Formular, zu dem er gehört, sonst über der Liste. */
const problemHere = computed(() => (writing.value === start.form.value ? start.problem.value : undefined))
/** Das Eingabefeld für Ideen, unter ihrer Liste oder daneben. */
const idea = computed(() => ({
  modelValue: start.drafts.get(ideaForm) ?? '',
  starting: start.starting.value && start.form.value === ideaForm,
  problem: problemHere.value,
  'onUpdate:modelValue': (text: string) => start.drafts.set(ideaForm, text),
  onStart: start.start,
  onDevice: () => go({ tab: 'device' })
}))
/** Über dem Geöffneten; auf dem Handy ist die Liste dann verdeckt. */
const banner = computed(() => (detail.value ? news.value : undefined))
const notice = computed(() => {
  if (news.value) return detail.value ? undefined : news.value
  if (start.problem.value && !problemHere.value) return startProblemText(start.problem.value, t.value)
  return unsaved.value ? t.value.unsaved : undefined
})

/** `from`: die Kennung der Zeile, zu der es zurückgeht. */
function go(next: Route, from?: string): void {
  // Im Formular steht der Grund schon; endet der Start erst danach, sagt ihn die Liste.
  if (problemHere.value) start.problem.value = undefined
  move(next)
  settle(from)
}
function settle(from?: string): void {
  news.value = undefined
  void settleFocus(from)
}
/** Woher man eine Session öffnete: der Pull Request oder die Liste. */
const origin = (): Route => ({ tab: route.value.tab, ...(route.value.pull && { pull: route.value.pull }) })
/** Zurück zu dem, worüber das Formular liegt. */
function closeForm(): void {
  const { session: continued } = route.value
  go({ ...origin(), ...(continued && { session: continued }) })
}
/** Der Draft-PR einer Idee; bis das Backlog ihn kennt, öffnet sich nur die Liste. */
function openPull(project: string, number: number): void {
  const row = pulls.list.value?.rows.find((item) => item.number === number && item.project === project)
  go({ tab: 'pulls', ...(row && { pull: row }) })
}
function leave(): void {
  go(origin())
  news.value = t.value.gone
}
function leavePull(): void {
  go({ tab: 'pulls' })
  news.value = t.value.pulls.gone
}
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
      <TabBar :tab="route.tab" :waiting="counts" :pulls="device.pulls" @select="go({ tab: $event })" />
      <DisconnectedBanner />
      <NoticeLine :text="banner" />
      <div ref="panes" class="panes" :class="{ detail }">
        <div class="master">
          <NoticeLine :text="notice" />
          <template v-if="route.tab === 'idea'">
            <IdeaList
              :ideas="ideas"
              :selected="selected"
              @open="go({ tab: 'idea', session: $event })"
              @another="go({ tab: 'idea' })"
            />
            <IdeaForm v-if="!wide" v-bind="idea" />
          </template>
          <SessionList
            v-else-if="route.tab === 'sessions'"
            :rows="others"
            :selected="selected"
            :creating="form === ''"
            @open="go({ tab: 'sessions', session: $event })"
            @create="go({ tab: 'sessions', form: true })"
          />
          <PullList
            v-else-if="route.tab === 'pulls'"
            v-model:project="backlog"
            :list="pulls.list.value"
            :failed="pulls.failed.value"
            :selected="selected"
            @open="go({ tab: 'pulls', pull: $event })"
            @retry="pulls.refresh"
          />
          <DeviceView v-else :installed="installed" :needs-help="needsHelp" @install="install" />
        </div>
        <IdeaForm v-if="wide && writing === ideaForm" class="view" v-bind="idea" />
        <NewSession
          v-else-if="form !== undefined"
          :key="form"
          :model-value="start.drafts.get(form) ?? ''"
          class="view"
          :source="source"
          :starting="start.starting.value"
          :problem="problemHere"
          @update:model-value="start.drafts.set(form, $event)"
          @start="start.start"
          @back="closeForm"
          @device="go({ tab: 'device' })"
        />
        <SessionView
          v-else-if="session"
          :key="session.id"
          class="view"
          :session="session"
          :draft="drafts.get(session.id) ?? ''"
          :delivered="clearDraft"
          @update:draft="drafts.set(session.id, $event)"
          @back="go(origin(), session.id)"
          @device="go({ tab: 'device' })"
          @continue="go({ ...origin(), session, form: true, from: $event })"
          @gone="leave"
          @pull="openPull(session.project, $event)"
        />
        <PullView
          v-else-if="pull"
          :key="pull.id"
          class="view"
          :pull="pull"
          :rows="rows"
          @open="go({ tab: 'pulls', pull, session: $event })"
          :model-value="start.drafts.get(pull.id) ?? ''"
          :starting="start.starting.value && start.form.value === pull.id"
          :problem="problemHere"
          @update:model-value="start.drafts.set(pull.id, $event)"
          @start="start.start"
          @device="go({ tab: 'device' })"
          @ci="pulls.noteCi(pull.id, $event)"
          @handed="wide && pulls.refresh()"
          @back="go({ tab: 'pulls' }, pull.id)"
          @gone="leavePull"
        />
      </div>
    </template>
  </div>
</template>
