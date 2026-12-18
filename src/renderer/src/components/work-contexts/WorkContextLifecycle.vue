<script setup lang="ts">
/**
 * Aktionen am Zustand eines Arbeitsstands im Editor (M15, Ticket 57; Clickdummy Weg 10): nur die,
 * die im Zustand gelten. Abschließen bestätigt der Nutzer eigens (D11); Pausieren beendet keine
 * Session. Das Zustandswort steht in der Zeile unter dem Titel.
 */
import { computed, ref } from 'vue'
import { useMessages } from '../../composables/use-i18n'
import { useWorkContextLifecycleStore } from '../../stores/work-context-lifecycle'
import { lifecycleActions, type LifecycleAction } from '../../../../shared/work-contexts/lifecycle'
import type { WorkContext } from '../../../../shared/work-contexts/model'

const props = defineProps<{ context: WorkContext }>()

const t = useMessages()
const lifecycle = useWorkContextLifecycleStore()
const words = computed(() => t.value.workContextLifecycle)
const state = computed(() => props.context.state ?? 'active')
const actions = computed(() => lifecycleActions({ state: state.value, previous: props.context.previous }))
const confirming = ref(false)
const busy = ref(false)

const label = (action: LifecycleAction): string =>
  action === 'resume' && state.value === 'completed' ? words.value.reopen : words.value.actions[action]

async function run(action: LifecycleAction): Promise<void> {
  if (action === 'complete' && !confirming.value) {
    confirming.value = true
    return
  }
  confirming.value = false
  busy.value = true
  try {
    await lifecycle.setState(props.context.id, action)
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <span class="lifecycle" role="group" :aria-label="words.state">
    <template v-if="confirming">
      <span role="status">{{ words.confirmComplete }}</span>
      <button type="button" class="button primary" :disabled="busy" @click="run('complete')">
        {{ words.actions.complete }}
      </button>
      <button type="button" class="button" @click="confirming = false">{{ words.keepWorking }}</button>
    </template>
    <template v-else>
      <button
        v-for="action in actions"
        :key="action"
        type="button"
        class="button"
        :disabled="busy"
        @click="run(action)"
      >
        {{ label(action) }}
      </button>
    </template>
  </span>
</template>

<style scoped>
.lifecycle {
  display: inline-flex;
  flex-wrap: wrap;
  gap: 6px;
  align-items: center;
}
</style>
