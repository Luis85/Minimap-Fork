<script setup lang="ts">
/** Ein Pull Request zum Lesen: Stand, laufende Sessions, Beschreibung mit Tickets, Änderungen, Prüfungen und Diskussion. Von hier beginnt eine Session dazu. */
import { computed, ref, useId, watch } from 'vue'
import type { RemoteRow } from '../../../../shared/remote'
import type { RemotePull } from '../../../../shared/remote/pulls'
import AppIcon from '../../components/ui/AppIcon.vue'
import { usePrMessages } from '../../composables/use-pr-messages'
import { useConnection } from '../composables/use-connection'
import { useHandover } from '../composables/use-handover'
import { usePull } from '../composables/use-pull'
import { usePullSessions } from '../composables/use-pull-sessions'
import { useRemoteText } from '../composables/use-remote-text'
import { ciOf, pullTabWord, stateWords } from '../pull-words'
import type { PullTab } from '../route'
import HandoverState from './HandoverState.vue'
import PullPanel from './PullPanel.vue'
import PullSessions from './PullSessions.vue'
import PullTabs from './PullTabs.vue'
import ViewHeader from './ViewHeader.vue'

const props = defineProps<{
  /** Die Zeile der Liste; sie steht da, bis die Einzelheiten geladen sind, und auch ohne sie. */
  pull: RemotePull
  /** Die Liste der Sessions; ohne ist die erste noch unterwegs. */
  rows: RemoteRow[] | undefined
}>()
const emit = defineEmits<{
  back: []
  gone: []
  ci: [ci: NonNullable<RemotePull['ci']>]
  /** Übergeben oder zurückgenommen: Im Backlog steht er jetzt woanders. */
  handed: []
  open: [row: RemoteRow]
  /** Eine Session dazu beginnen, im Projekt mit dieser Kennung. */
  start: [project: string]
}>()
const t = useRemoteText()
const messages = usePrMessages()
const { online, device } = useConnection()
const { sessions, noWorktree, startIn } = usePullSessions(props.pull.id, () => props.rows)
const { answer, loading, failed, load } = usePull(props.pull.id, () => emit('gone'))

const {
  running: handing,
  problem: unhanded,
  hand
} = useHandover(async () => {
  await load()
  emit('handed')
})
const mayHand = computed(() => device.value.start)

const panel = useId()
const tab = ref<PullTab>('overview')
const row = computed(() => answer.value?.row ?? props.pull)
const view = computed(() => answer.value?.view)
const checked = computed(() => ciOf(view.value?.checks))
// Die Liste zeigt danach dasselbe Wort.
watch(answer, () => {
  if (checked.value) emit('ci', checked.value)
})
const states = computed(() => {
  const ci = checked.value ?? row.value.ci
  return stateWords({ ...row.value, ...(ci && { ci }) }, messages.value.pullRequests, t.value.pulls)
})
const problem = computed(() => {
  if (failed.value) return t.value.pulls.unread
  return view.value?.problem && t.value.pulls.problem[view.value.problem]
})
</script>

<template>
  <article>
    <ViewHeader :title="row.title" @back="$emit('back')" />
    <p class="state">
      <span v-if="row.number !== undefined">#{{ row.number }}</span>
      <span v-for="word in states" :key="word.text" :class="{ bad: word.bad }">{{ word.text }}</span>
      <span v-if="noWorktree">{{ t.pulls.noWorktree }}</span>
    </p>
    <PullTabs v-model="tab" :panel="panel" />
    <div v-if="problem" class="notice problem" role="status">
      <span>{{ problem }}</span>
      <button type="button" class="button" :disabled="loading" @click="load">{{ t.retry }}</button>
    </div>
    <p v-if="unhanded" class="notice" role="alert">{{ t.autopilot.problem[unhanded] }}</p>
    <div
      :id="panel"
      :key="tab"
      class="scroll"
      role="tabpanel"
      tabindex="0"
      :aria-label="pullTabWord(tab, messages.pullRequests)"
    >
      <div v-if="tab === 'overview' && row.handover" class="autopilot">
        <HandoverState
          :state="row.handover"
          :allowed="mayHand"
          :locked="handing || !online"
          @back="hand(row.id, false)"
        />
      </div>
      <PullSessions v-if="tab === 'overview' && sessions.length" :sessions="sessions" @open="$emit('open', $event)" />
      <p v-if="!view && loading" class="empty" role="status">{{ t.loading }}</p>
      <PullPanel v-else-if="view" :tab="tab" :view="view" :project="row.project" />
    </div>
    <div v-if="startIn || (row.ready && mayHand)" class="dock choice">
      <button
        v-if="row.ready && mayHand"
        type="button"
        class="button"
        :disabled="handing || !online"
        @click="hand(row.id, true)"
      >
        {{ t.autopilot.give }}
      </button>
      <button v-if="startIn" type="button" class="button primary" :disabled="!online" @click="$emit('start', startIn)">
        <AppIcon name="plus" />{{ t.pulls.start }}
      </button>
    </div>
  </article>
</template>

<style scoped>
.state {
  display: flex;
  flex: none;
  flex-wrap: wrap;
  gap: 2px 14px;
  margin: 0;
  padding: 10px 16px 6px;
  color: var(--muted);
  font-size: var(--text-m);
  overflow-wrap: anywhere;
}

.autopilot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  min-height: 44px;
  margin-top: 8px;
}

.problem {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
  justify-content: space-between;
}
</style>
