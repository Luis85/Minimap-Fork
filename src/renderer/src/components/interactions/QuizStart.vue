<script setup lang="ts">
/**
 * Der Start eines Quiz (agent-driven-interactions/28): Lernziel, Anzahl der Aufgaben, Grenze zum Bestehen und die
 * Wahl zwischen Lernen und Selbsttest. Erst „Quiz starten“ legt einen Versuch an.
 */
import { computed, ref } from 'vue'
import type { QuizFrame } from '../../../../shared/interactions/quick/quiz'
import type { QuizMode } from '../../../../shared/interactions/quiz-attempt'
import type { QuizAction } from '../../../../shared/interactions/quiz-run'
import { useMessages } from '../../composables/use-i18n'
import ChoiceField from './ChoiceField.vue'

defineProps<{ frame: QuizFrame; locked?: boolean | undefined }>()
const emit = defineEmits<{ act: [action: QuizAction] }>()

const t = useMessages()
const words = computed(() => t.value.interactions.quiz)
const mode = ref<QuizMode>('learn')
const modes = computed(() => [
  { id: 'learn', label: words.value.mode.learn },
  { id: 'test', label: words.value.mode.test }
])
const pick = (id: string) => (mode.value = id === 'test' ? 'test' : 'learn')
</script>

<template>
  <section class="quiz-start" data-test="quiz-start">
    <dl class="facts">
      <template v-if="frame.goal">
        <dt>{{ words.goal }}</dt>
        <dd dir="auto">{{ frame.goal }}</dd>
      </template>
      <dd class="plain">{{ words.tasks(frame.tasks.length) }}</dd>
      <dd v-if="frame.passPercent !== undefined" class="plain">{{ words.passAt(frame.passPercent) }}</dd>
    </dl>
    <ChoiceField :legend="words.modeLabel" :options="modes" :value="mode" :disabled="locked" @pick="pick" />
    <div class="actions">
      <button
        type="button"
        class="button primary"
        :disabled="locked"
        data-test="quiz-start-button"
        @click="emit('act', { type: 'start', mode })"
      >
        {{ words.start }}
      </button>
    </div>
  </section>
</template>

<style scoped>
.quiz-start {
  display: grid;
  gap: 12px;
}

.facts {
  display: grid;
  grid-template-columns: max-content minmax(0, 1fr);
  gap: 4px 12px;
  margin: 0;
}

.facts dt {
  color: var(--muted);
}

.facts dd {
  margin: 0;
}

.facts .plain {
  grid-column: 1 / -1;
  color: var(--muted);
}

.actions {
  display: flex;
  justify-content: flex-end;
}
</style>
