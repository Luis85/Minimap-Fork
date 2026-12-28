<script setup lang="ts">
/**
 * Wie weit der Rechner mit einer neuen Session ist (remote-control/296): die eigene Nachricht, darunter jeder Schritt.
 * Scheitert einer, stehen dort der Grund und „Erneut versuchen“. Gilt für jeden Start vom Handy.
 */
import { computed, onScopeDispose, ref, watch } from 'vue'
import UButton from '@nuxt/ui/components/Button.vue'
import type { StartProblem } from '../../api/starts'
import type { ImageInput } from '../../composables/use-images'
import { usePhone } from '../../composables/use-phone'
import { useRemoteText } from '../../composables/use-remote-text'
import { startProblemText } from '../../start/start-choice'
import ChatMessage from '../chat/ChatMessage.vue'
import ScreenNotice from '../frame/ScreenNotice.vue'

/** Ab da dauert ein Schritt auffällig lange. */
const SLOW_MS = 30_000

const props = defineProps<{
  starting: boolean
  problem?: StartProblem | undefined
  /** Die Nachricht, solange sie nirgends sonst steht. */
  text?: string | undefined
  images?: ImageInput | undefined
  /** Über dem Eingabefeld: nur so hoch, dass dahinter noch etwas zu sehen ist. */
  docked?: boolean
}>()
defineEmits<{ retry: [] }>()
defineSlots<{
  /** Was sich zu einem gescheiterten Start noch tun lässt. */
  default?(): unknown
}>()
const t = useRemoteText()
const { progress, cancel, stopping } = usePhone().starts

const why = computed(() => props.problem && startProblemText(props.problem, t.value))
/** Was mit der Nachricht mitgeht. */
const carried = computed(() => {
  const { list, files, mentions } = props.images ?? {}
  return { images: list?.length, previews: list, files: files?.map(({ name }) => name), mentions: mentions?.list }
})
/** Der Grund gehört zu einem Schritt; ein zweiter Start begann gar nicht erst. */
const failed = computed(
  () => !props.starting && !!progress.value && !!props.problem && props.problem.reason !== 'occupied'
)
const rows = computed(() => {
  const { steps = [], running = 'checking' } = progress.value ?? {}
  const at = props.problem?.step ?? running
  const listed = steps.includes(at) ? steps : [...steps, at]
  const now = listed.indexOf(at)
  const here: StepState = failed.value ? 'failed' : 'running'
  const stateAt = (index: number): StepState => (index < now ? 'done' : index > now ? 'waiting' : here)
  return listed.map((id, index) => ({ id, state: stateAt(index) }))
})

type StepState = 'waiting' | 'running' | 'done' | 'failed'
const marks: Record<StepState, string> = { waiting: '', running: '', done: '✓', failed: '!' }

const slow = ref(false)
let timer: ReturnType<typeof setTimeout> | undefined
watch(
  () => (props.starting ? progress.value?.since : undefined),
  (since) => {
    clearTimeout(timer)
    slow.value = false
    if (since === undefined) return
    timer = setTimeout(() => (slow.value = true), Math.max(0, since + SLOW_MS - performance.now()))
  },
  { immediate: true }
)
onScopeDispose(() => clearTimeout(timer))
</script>

<template>
  <section v-if="starting || failed" class="start" :class="{ docked }" :aria-label="t.startSteps.label">
    <ChatMessage v-if="starting && text" :text="text" v-bind="carried" />
    <ol aria-live="polite">
      <li
        v-for="{ id, state } in rows"
        :key="id"
        :data-step="id"
        :data-state="state"
        :aria-current="state === 'running' ? 'step' : undefined"
      >
        <span class="mark" aria-hidden="true"
          ><i v-if="state === 'running'" class="spinner" /><template v-else>{{ marks[state] }}</template></span
        >
        <span>{{ t.startSteps.steps[id] }}</span><small>{{ t.startSteps.state[state] }}</small>
      </li>
    </ol>
    <p v-if="slow" class="slow" role="status">{{ t.startSteps.slow }}</p>
    <UButton v-if="starting" color="neutral" variant="outline" :disabled="stopping" @click="cancel">{{
      stopping ? t.startSteps.stopping : t.cancel
    }}</UButton>
    <div v-if="failed" class="why">
      <span role="alert">{{ why }}</span>
      <UButton color="neutral" variant="outline" @click="$emit('retry')">{{ t.retry }}</UButton>
      <slot />
    </div>
  </section>
  <ScreenNotice v-else alert :text="why"><slot /></ScreenNotice>
</template>

<style scoped>
.start {
  flex: none;
  font-size: var(--text-m);
}

.docked {
  max-height: 45dvh;
  padding: 0 16px 4px;
  overflow-y: auto;
}

ol {
  padding: 0;
  margin: 8px 0;
  list-style: none;
}

li {
  display: flex;
  gap: 10px;
  align-items: center;
  min-height: 28px;
  color: var(--muted);
}

small {
  margin-inline-start: auto;
  font-size: var(--text-s);
}

.mark {
  display: grid;
  flex: none;
  place-items: center;
  width: 18px;
  height: 18px;
  font-size: var(--text-s);
  font-weight: 600;
  border: 1px solid var(--line-strong);
  border-radius: 50%;
}

[data-state='running'] {
  font-weight: 500;
  color: var(--text);
}

[data-state='running'] .mark {
  border-color: transparent;
}

[data-state='running'] small {
  color: var(--accent);
}

[data-state='done'] .mark {
  color: var(--green);
  border-color: currentColor;
}

[data-state='failed'] :is(.mark, small) {
  color: var(--red);
  border-color: currentColor;
}

.slow {
  margin: 0 0 8px;
  color: var(--muted);
}

.why {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
  margin-bottom: 8px;
  overflow-wrap: anywhere;
}

.why > [role='alert'] {
  flex: 1 1 12rem;
}
</style>
