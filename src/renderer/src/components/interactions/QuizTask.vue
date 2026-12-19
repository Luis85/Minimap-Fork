<script setup lang="ts">
/**
 * Eine Quizaufgabe im Lauf (agent-driven-interactions/28). Lernen: Hinweis auf Wunsch, „Antwort prüfen“ zeigt
 * Rückmeldung mit Lösung, Erklärung und Beleg, danach weiter. Selbsttest: Antwort ändern, markieren, zurück und
 * weiter bis zur Übersicht; Lösungen erst nach der Abgabe. Beim Wechsel der Aufgabe bekommt ihre Frage den Fokus.
 */
import { computed, nextTick, useId, useTemplateRef, watch } from 'vue'
import type { QuizFrame } from '../../../../shared/interactions/quick/quiz'
import type { QuizAction } from '../../../../shared/interactions/quiz-run'
import type { QuizRunView } from '../../../../shared/interactions/quiz-run-view'
import { useMessages } from '../../composables/use-i18n'
import { neighbours, runTask, type QuizValue } from '../../interactions/quiz-view'
import QuizAnswer from './QuizAnswer.vue'
import QuizFeedback from './QuizFeedback.vue'

const props = defineProps<{
  frame: QuizFrame
  attempt: NonNullable<QuizRunView['attempt']>
  errors: ReadonlySet<string>
  locked?: boolean | undefined
}>()
const emit = defineEmits<{ act: [action: QuizAction] }>()

const t = useMessages()
const words = computed(() => t.value.interactions.quiz)
const heading = useTemplateRef<HTMLElement>('heading')
const errorId = useId()

const learn = computed(() => props.attempt.mode === 'learn')
const place = computed(() => neighbours(props.attempt))
const taskId = computed(() => props.attempt.at ?? props.attempt.order[0])
const task = computed(() => props.frame.tasks.find((each) => each.id === taskId.value))
const state = computed(() => runTask(props.attempt, taskId.value))
const checked = computed(() => state.value?.feedback !== undefined)
const marked = computed(() => taskId.value !== undefined && props.attempt.marks.includes(taskId.value))
const failed = computed(() => taskId.value !== undefined && props.errors.has(taskId.value))
const position = computed(() =>
  words.value.position(
    words.value.mode[props.attempt.mode],
    place.value.index + 1,
    props.attempt.order.length,
    props.attempt.retryOf !== undefined
  )
)

watch(taskId, async () => {
  await nextTick()
  heading.value?.focus()
})

function answer(value: QuizValue | null): void {
  if (taskId.value) emit('act', { type: 'answer', taskId: taskId.value, value })
}

function go(target: string | undefined): void {
  if (target) emit('act', { type: 'go', taskId: target })
}

/** Die Hauptaktion: prüfen, weiter, zur Übersicht oder (Lernen, letzte Aufgabe) auswerten. */
function main(): void {
  const id = taskId.value
  if (!id) return
  if (learn.value && !checked.value) return emit('act', { type: 'check', taskId: id })
  if (place.value.next) return go(place.value.next)
  emit('act', learn.value ? { type: 'submit' } : { type: 'review' })
}

const mainLabel = computed(() => {
  if (learn.value && !checked.value) return words.value.check
  if (place.value.next) return words.value.next
  return learn.value ? words.value.finish : words.value.toReview
})
</script>

<template>
  <section v-if="task && taskId" class="quiz-task" data-test="quiz-task" :data-task="taskId">
    <p class="position">
      <span data-test="quiz-position">{{ position }}</span>
      <span class="points">{{ words.points(String(task.points)) }}</span>
      <span v-if="marked" class="tag">{{ words.marked }}</span>
    </p>
    <h3 ref="heading" tabindex="-1" dir="auto">{{ task.question }}</h3>
    <QuizAnswer
      :task="task"
      :value="state?.answer"
      :disabled="locked || checked"
      :error-id="failed ? errorId : undefined"
      @answer="answer"
    />
    <p v-if="failed" :id="errorId" class="error" role="alert" data-test="quiz-error">
      {{ words.missing }}
    </p>
    <template v-if="learn">
      <p v-if="state?.hint" class="hint" data-test="quiz-hint">
        <strong>{{ words.hint }}</strong> · <span dir="auto">{{ state.hint }}</span>
      </p>
      <QuizFeedback v-if="state?.feedback" :task="task" :feedback="state.feedback" />
    </template>
    <div class="actions">
      <button v-if="place.previous" type="button" class="button quiet" :disabled="locked" @click="go(place.previous)">
        {{ words.back }}
      </button>
      <button
        v-if="learn && task.hint && !state?.hint && !checked"
        type="button"
        class="button quiet"
        :disabled="locked"
        data-test="quiz-show-hint"
        @click="emit('act', { type: 'hint', taskId })"
      >
        {{ words.showHint }}
      </button>
      <button
        v-if="!learn"
        type="button"
        class="button quiet"
        :aria-pressed="marked"
        :disabled="locked"
        data-test="quiz-mark"
        @click="emit('act', { type: 'mark', taskId })"
      >
        {{ marked ? words.unmark : words.mark }}
      </button>
      <button
        v-if="!learn && place.next"
        type="button"
        class="button quiet"
        :disabled="locked"
        @click="emit('act', { type: 'review' })"
      >
        {{ words.toReview }}
      </button>
      <button type="button" class="button primary" :disabled="locked" data-test="quiz-main" @click="main">
        {{ mainLabel }}
      </button>
    </div>
  </section>
</template>

<style scoped>
.quiz-task {
  display: grid;
  gap: 10px;
}

.position {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 12px;
  margin: 0;
  color: var(--muted);
  font-size: var(--text-s);
}

.tag {
  color: var(--accent);
}

h3 {
  margin: 0;
  overflow-wrap: anywhere;
}

.error {
  margin: 0;
  color: var(--red);
}

.hint {
  margin: 0;
}

.actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 8px;
}
</style>
