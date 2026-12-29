<script setup lang="ts">
/**
 * Eine Frage, die ein Agent als eigene Ansicht stellt (remote-control/431). Eine Auswahl lässt sich hier beantworten; von
 * jeder anderen steht der Text da, dazu gehen eigene Worte und Ablehnen. Nach der Antwort zeigt sie, was gilt.
 */
import UButton from '@nuxt/ui/components/Button.vue'
import { computed, ref, watch } from 'vue'
import type { RemoteQuestion } from '../../../../../shared/remote/question'
import { MESSAGE_LIMIT } from '../../../../../shared/remote'
import { useQuestionAnswer, type GivenAnswer } from '../../composables/use-question-answer'
import { useRemoteText } from '../../composables/use-remote-text'
import { useTapGuard } from '../../composables/use-tap-guard'
import AskCard from './AskCard.vue'
import ChoiceRows from './ChoiceRows.vue'
import CopyAnswer from './CopyAnswer.vue'

const props = defineProps<{
  session: string
  question: RemoteQuestion
  /** Dieses Gerät darf antworten. */
  permitted: boolean
  locked: boolean
}>()
const emit = defineEmits<{ renew: [question: RemoteQuestion]; close: [] }>()
/** Der angefangene Text; er bleibt auf diesem Gerät. */
const own = defineModel<string>('own', { required: true })
const t = useRemoteText()
const OWN = ' own'
const { answer, underway, problem } = useQuestionAnswer(props.session, (question) => emit('renew', question))
const waiting = useTapGuard(() => props.question.version)

const open = computed(() => props.question.state === 'open')
const heading = computed(() =>
  props.question.state === 'open' ? t.value.question : t.value.questions.state[props.question.state]
)
const subject = computed(() => props.question.text ?? props.question.title)
const chosen = ref(own.value.trim() ? OWN : '')
// Was zur vorigen Fassung gewählt war, gilt der neuen nicht; geschriebener Text bleibt.
watch(
  () => props.question.version,
  () => (chosen.value = own.value.trim() ? OWN : '')
)
const choices = computed(() => {
  const { options, recommendedId } = props.question
  if (!options) return []
  const offered = options.map(({ id, label, description }) => ({
    ...{ value: id, label },
    ...(description && { detail: description }),
    ...(id === recommendedId && { recommended: true })
  }))
  return [...offered, { value: OWN, label: t.value.ownAnswer }]
})
const writes = computed(() => !choices.value.length || chosen.value === OWN)
const given = computed<GivenAnswer | undefined>(() => {
  if (!writes.value) return chosen.value ? { action: 'option', optionId: chosen.value } : undefined
  const text = own.value.trim()
  return text ? { action: 'own', text } : undefined
})
const settled = computed(() => {
  const { answer: valid, options } = props.question
  return valid?.text ?? options?.find(({ id }) => id === valid?.optionId)?.label
})
/** Der eigene Text galt nicht; nach der eigenen Antwort steht er als Antwort da. */
const unsent = computed(() => (!open.value && own.value.trim() && own.value.trim() !== settled.value ? own.value : ''))
const inert = computed(() => props.locked || waiting.value || !!underway.value)

async function submit(answered: GivenAnswer | undefined): Promise<void> {
  if (!answered || inert.value) return
  const wrote = own.value
  if ((await answer(props.question, answered)) && answered.action === 'own' && own.value === wrote) own.value = ''
}
function close(): void {
  own.value = ''
  emit('close')
}
</script>

<template>
  <AskCard :label="t.question" :data-question="question.id">
    <template #title>{{ heading }}</template>
    <p class="subject">{{ subject }}</p>
    <ul v-if="question.outline" class="points">
      <li v-for="(line, index) in question.outline" :key="index" :class="{ under: line.depth }">{{ line.text }}</li>
    </ul>
    <p v-if="open && !question.options" class="note">{{ t.questions.onComputer }}</p>
    <template v-if="open && permitted">
      <ChoiceRows v-if="choices.length" v-model="chosen" :label="subject" :choices="choices" :disabled="!!underway" />
      <textarea
        v-if="writes"
        v-model="own"
        rows="3"
        :maxlength="MESSAGE_LIMIT"
        :aria-label="t.ownAnswer"
        :placeholder="choices.length ? undefined : t.ownAnswer"
        :readonly="!!underway"
      ></textarea>
    </template>
    <p v-else-if="open" class="note">{{ t.questions.right }}</p>
    <p v-else-if="settled" class="settled">{{ settled }}</p>
    <p v-if="!open && question.hold" class="note">{{ t.questions.hold[question.hold] }}</p>
    <div v-if="unsent" class="unsent">
      <p class="note">{{ t.questions.unsent }}</p>
      <p>{{ unsent }}</p>
      <CopyAnswer :text="unsent" />
    </div>
    <p v-if="problem" class="problem" role="alert">{{ t.questions.problem[problem] }}</p>
    <div v-if="open && permitted" class="actions">
      <UButton
        color="neutral"
        variant="ghost"
        :disabled="inert"
        :aria-busy="underway === 'decline'"
        @click="submit({ action: 'decline' })"
        >{{ t.deny }}</UButton
      >
      <UButton :disabled="inert || !given" :aria-busy="!!underway && underway !== 'decline'" @click="submit(given)">{{
        t.reply
      }}</UButton>
    </div>
    <div v-else-if="!open" class="actions">
      <UButton color="neutral" variant="ghost" @click="close">{{ t.close }}</UButton>
    </div>
  </AskCard>
</template>

<style scoped>
.subject {
  margin: 4px 0 0;
  font-size: var(--text-l);
  font-weight: 650;
  overflow-wrap: anywhere;
  white-space: pre-wrap;
}

.points {
  margin: 10px 0 0;
  padding: 0;
  list-style: none;
}

.points li {
  margin-top: 6px;
  overflow-wrap: anywhere;
  white-space: pre-wrap;
}

.points .under {
  margin-top: 2px;
  padding-left: 12px;
  color: var(--muted);
}

.note {
  margin: 10px 0 0;
  color: var(--muted);
  font-size: var(--text-s);
}

.settled,
.unsent p:not(.note) {
  margin: 8px 0 0;
  overflow-wrap: anywhere;
  white-space: pre-wrap;
}

.problem {
  margin: 10px 0 0;
  color: var(--red);
}

/* Unter 16 px vergrößert iOS beim Antippen die ganze Seite. */
textarea {
  box-sizing: border-box;
  width: 100%;
  margin-top: 10px;
  font-size: 16px;
  resize: none;
}

.actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 12px;
}
</style>
