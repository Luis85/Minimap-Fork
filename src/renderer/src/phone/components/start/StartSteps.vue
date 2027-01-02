<script setup lang="ts">
/** Die Schritte eines Starts untereinander, jeder mit seinem Stand. */
import { computed } from 'vue'
import type { StartProblem } from '../../api/starts'
import { usePhone } from '../../composables/use-phone'
import { useRemoteText } from '../../composables/use-remote-text'

const props = defineProps<{
  /** Der Start ist gescheitert, und zwar an diesem Schritt; ohne ihn am laufenden. */
  failed: boolean
  at: StartProblem['step']
}>()
const t = useRemoteText()
const { progress } = usePhone().starts

type StepState = 'waiting' | 'running' | 'done' | 'failed'
const marks: Record<StepState, string> = { waiting: '', running: '', done: '✓', failed: '!' }
const rows = computed(() => {
  const { steps = [], running = 'checking' } = progress.value ?? {}
  const at = props.at ?? running
  const listed = steps.includes(at) ? steps : [...steps, at]
  const now = listed.indexOf(at)
  const here: StepState = props.failed ? 'failed' : 'running'
  const stateAt = (index: number): StepState => (index < now ? 'done' : index > now ? 'waiting' : here)
  return listed.map((id, index) => ({ id, state: stateAt(index) }))
})
</script>

<template>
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
</template>

<style scoped>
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
</style>
