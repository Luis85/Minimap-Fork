<script setup lang="ts">
/** Remote Control auf dem Handy: links bzw. zuerst der gewählte Reiter, daneben oder darüber eine geöffnete Session. */
import { computed, reactive, ref, watch } from 'vue'
import { useConnection } from './composables/use-connection'
import { useNewSession } from './composables/use-new-session'
import { useInstall } from './composables/use-install'
import { useRemoteText } from './composables/use-remote-text'
import { useSessions } from './composables/use-sessions'
import { useWide } from './composables/use-wide'
import type { Route } from './route'
import { startProblemText } from './start-choice'
import DisconnectedBanner from './views/DisconnectedBanner.vue'
import DeviceView from './views/DeviceView.vue'
import NewSession from './views/NewSession.vue'
import PairingView from './views/PairingView.vue'
import SessionList from './views/SessionList.vue'
import SessionView from './views/SessionView.vue'
import TabBar from './views/TabBar.vue'

const t = useRemoteText()
const { paired, pairing, online, seenAt, unsaved } = useConnection()
const route = ref<Route>({ tab: 'sessions' })
const wide = useWide()
// Hier statt in der Ansicht: Der Browser bietet den Dialog gleich nach dem Laden an.
const { installed, needsHelp, install } = useInstall()
const { rows, waiting } = useSessions(() => wide.value || !route.value.session)
const session = computed(() => {
  const open = route.value.session
  return open && (rows.value?.find((row) => row.id === open.id) ?? open)
})
const detail = computed(() => !!session.value || !!route.value.form)
const ended = ref(false)
/** Nicht abgeschickte Texte je Session, bis die Seite neu lädt. */
const drafts = reactive(new Map<string, string>())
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
  if (ended.value) return t.value.gone
  if (start.problem.value && !problemHere.value) return startProblemText(start.problem.value, t.value)
  return unsaved.value ? t.value.unsaved : undefined
})

function go(next: Route): void {
  // Im Formular steht der Grund schon; endet der Start erst danach, sagt ihn die Liste.
  if (problemHere.value) start.problem.value = undefined
  route.value = next
  ended.value = false
}
/** Zurück zur Session, die das Formular fortsetzt, sonst zur Liste. */
function closeForm(): void {
  const { session: continued } = route.value
  go({ tab: 'sessions', ...(continued && { session: continued }) })
}
function leave(): void {
  go({ tab: 'sessions' })
  ended.value = true
}
watch(paired, (now) => {
  if (now) return
  go({ tab: 'sessions' })
  rows.value = undefined
  drafts.clear()
  start.reset()
})
</script>

<template>
  <div class="remote">
    <PairingView v-if="!paired || pairing" />
    <template v-else>
      <DisconnectedBanner v-if="!online" :seen-at="seenAt" />
      <div class="panes" :class="{ detail }">
        <div class="master">
          <p v-if="notice" class="notice" role="status">{{ notice }}</p>
          <SessionList
            v-if="route.tab === 'sessions'"
            :rows="rows"
            :selected="session?.id"
            :creating="form === ''"
            @open="go({ tab: 'sessions', session: $event })"
            @create="go({ tab: 'sessions', form: true })"
          />
          <DeviceView v-else :installed="installed" :needs-help="needsHelp" @install="install" />
          <TabBar :tab="route.tab" :waiting="waiting.length" @select="go({ tab: $event })" />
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
          :draft="drafts.get(session.id) ?? ''"
          @update:draft="drafts.set(session.id, $event)"
          @back="go({ tab: 'sessions' })"
          @device="go({ tab: 'device' })"
          @continue="go({ tab: 'sessions', session, form: true, from: $event })"
          @gone="leave"
        />
      </div>
    </template>
  </div>
</template>
