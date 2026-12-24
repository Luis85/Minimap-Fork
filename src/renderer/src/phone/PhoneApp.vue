<script setup lang="ts">
/** Remote Control auf dem Handy: links bzw. zuerst der gewählte Reiter, daneben oder darüber das Geöffnete. */
import { computed, reactive, ref, watch } from 'vue'
import { useConnection } from './composables/use-connection'
import { useNewSession } from './composables/use-new-session'
import { usePulls } from './composables/use-pulls'
import { useInstall } from './composables/use-install'
import { useRemoteText } from './composables/use-remote-text'
import { useSessions } from './composables/use-sessions'
import { useWide } from './composables/use-wide'
import type { PullFilter } from './pull-list'
import type { Route } from './route'
import { startProblemText } from './start-choice'
import DisconnectedBanner from './views/DisconnectedBanner.vue'
import DeviceView from './views/DeviceView.vue'
import NewSession from './views/NewSession.vue'
import PairingView from './views/PairingView.vue'
import PullList from './views/PullList.vue'
import PullView from './views/PullView.vue'
import SessionList from './views/SessionList.vue'
import SessionView from './views/SessionView.vue'
import TabBar from './views/TabBar.vue'

const t = useRemoteText()
const { paired, pairing, unsaved, device } = useConnection()
const route = ref<Route>({ tab: 'sessions' })
const wide = useWide()
// Hier statt in der Ansicht: Der Browser bietet den Dialog gleich nach dem Laden an.
const { installed, needsHelp, install } = useInstall()
const { rows, waiting } = useSessions(() => wide.value || !route.value.session)
const session = computed(() => {
  const open = route.value.session
  return open && (rows.value?.find((row) => row.id === open.id) ?? open)
})
const pulls = usePulls(() => route.value.tab === 'pulls' && (wide.value || !route.value.pull))
const pull = computed(() => {
  const open = route.value.pull
  return open && (pulls.list.value?.rows.find((row) => row.id === open.id) ?? open)
})
/** Was in der Liste markiert ist. */
const selected = computed(() => (session.value ?? pull.value)?.id)
const detail = computed(() => !!selected.value || !!route.value.form)
const locked = computed(() => !paired.value || pairing.value)
/** Was gerade verschwand, während es offen war. */
const ended = ref<string>()
/** Filter der Pull Requests; sie überleben den Weg in einen und zurück. */
const pullChoice = reactive<{ filter: PullFilter; project: string }>({ filter: 'all', project: '' })
/** Nicht abgeschickte Texte je Session, bis die Seite neu lädt. */
const drafts = reactive(new Map<string, string>())
const draftOf = (id: string): string => drafts.get(id) ?? ''
/** Das offene Formular: leer für „Neue Session“, sonst die Session, die es fortsetzt. */
const form = computed(() => (route.value.form ? ((route.value.from && session.value?.id) ?? '') : undefined))
const start = useNewSession((row) => {
  // Wer das Formular inzwischen verließ, findet die Session in der Liste.
  if (form.value === start.form.value) go({ tab: 'sessions', session: row })
})
/** Der Grund steht im Formular, zu dem er gehört, sonst über der Liste. */
const problemHere = computed(() => (form.value === start.form.value ? start.problem.value : undefined))
const source = computed(() => {
  const { from } = route.value
  return from && session.value && { ...session.value, ...from }
})
/** Der Auftrag des offenen Formulars. */
const order = computed({
  get: () => start.drafts.get(form.value ?? '') ?? '',
  set: (text) => start.drafts.set(form.value ?? '', text)
})
const notice = computed(() => {
  if (ended.value) return ended.value
  if (start.problem.value && !problemHere.value) return startProblemText(start.problem.value, t.value)
  return unsaved.value ? t.value.unsaved : undefined
})

function go(next: Route): void {
  // Im Formular steht der Grund schon; endet der Start erst danach, sagt ihn die Liste.
  if (problemHere.value) start.problem.value = undefined
  route.value = next
  ended.value = undefined
}
/** Zurück zur Session, die das Formular fortsetzt, sonst zur Liste. */
function closeForm(): void {
  const { session: continued } = route.value
  go({ tab: 'sessions', ...(continued && { session: continued }) })
}
function leave(): void {
  go({ tab: 'sessions' })
  ended.value = t.value.gone
}
function leavePull(): void {
  go({ tab: 'pulls' })
  ended.value = t.value.pulls.gone
}
// Die Erweiterung ging am Rechner aus: Den Bereich gibt es nicht mehr.
watch(
  () => device.value.pulls,
  (offered) => {
    if (offered) return
    pulls.reset()
    if (route.value.tab === 'pulls') go({ tab: 'sessions' })
  }
)
watch(paired, (now) => {
  if (now) return
  go({ tab: 'sessions' })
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
      <DisconnectedBanner />
      <div class="panes" :class="{ detail }">
        <div class="master">
          <p v-if="notice" class="notice" role="status">{{ notice }}</p>
          <SessionList
            v-if="route.tab === 'sessions'"
            :rows="rows"
            :selected="selected"
            :creating="form === ''"
            @open="go({ tab: 'sessions', session: $event })"
            @create="go({ tab: 'sessions', form: true })"
          />
          <PullList
            v-else-if="route.tab === 'pulls'"
            v-model:filter="pullChoice.filter"
            v-model:project="pullChoice.project"
            :list="pulls.list.value"
            :failed="pulls.failed.value"
            :selected="selected"
            @open="go({ tab: 'pulls', pull: $event })"
            @retry="pulls.refresh"
          />
          <DeviceView v-else :installed="installed" :needs-help="needsHelp" @install="install" />
          <TabBar :tab="route.tab" :waiting="waiting.length" :pulls="device.pulls" @select="go({ tab: $event })" />
        </div>
        <NewSession
          v-if="form !== undefined"
          :key="form"
          v-model="order"
          class="view"
          :source="source"
          :starting="start.starting.value"
          :problem="problemHere"
          @start="start.start"
          @back="closeForm"
          @device="go({ tab: 'device' })"
        />
        <SessionView
          v-else-if="session"
          :key="session.id"
          class="view"
          :session="session"
          :draft="draftOf(session.id)"
          @update:draft="drafts.set(session.id, $event)"
          @back="go({ tab: 'sessions' })"
          @device="go({ tab: 'device' })"
          @continue="go({ tab: 'sessions', session, form: true, from: $event })"
          @gone="leave"
        />
        <PullView
          v-else-if="pull"
          :key="pull.id"
          class="view"
          :pull="pull"
          @ci="pulls.noteCi(pull.id, $event)"
          @back="go({ tab: 'pulls' })"
          @gone="leavePull"
        />
      </div>
    </template>
  </div>
</template>
