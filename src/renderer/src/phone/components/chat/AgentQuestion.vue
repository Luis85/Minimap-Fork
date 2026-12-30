<script setup lang="ts">
/**
 * Eine Frage, die ein Agent als eigene Ansicht stellt (remote-control/431). Eine Auswahl lässt sich hier beantworten; von
 * jeder anderen steht der Text da, dazu gehen eigene Worte und Ablehnen. Nach der Antwort zeigt sie, was gilt.
 */
import UButton from '@nuxt/ui/components/Button.vue'
import { computed, nextTick, ref, useTemplateRef, watch } from 'vue'
import type { RemoteQuestion } from '../../../../../shared/remote/question'
import { MESSAGE_LIMIT } from '../../../../../shared/remote'
import { useMessages } from '../../../composables/use-i18n'
import { subjectOf } from '../../chat/question-subject'
import { useQuestionAnswer, type GivenAnswer } from '../../composables/use-question-answer'
import { useRemoteText } from '../../composables/use-remote-text'
import { useTapGuard } from '../../composables/use-tap-guard'
import AskCard from './AskCard.vue'
import ChoiceRows from './ChoiceRows.vue'
import QuestionOutcome from './QuestionOutcome.vue'
import QuestionText from './QuestionText.vue'

const props = defineProps<{
  session: string
  question: RemoteQuestion
  /** Dieses Gerät darf antworten. */
  permitted: boolean
  locked: boolean
  /** Wechselt, sobald irgendeine Frage dieses Chats ihren Stand ändert. */
  moved: string
  /** Die Fassung, zu der `own` geschrieben ist. */
  ownFor: number
}>()
const emit = defineEmits<{ renew: [question: RemoteQuestion]; close: []; keep: [] }>()
/** Der angefangene Text; er bleibt auf diesem Gerät. */
const own = defineModel<string>('own', { required: true })
const t = useRemoteText()
const messages = useMessages()
const card = useTemplateRef<{ $el: HTMLElement }>('card')
const OWN = ' own'
const { answer, underway, problem } = useQuestionAnswer(props.session, (question) => emit('renew', question))
const waiting = useTapGuard(() => props.moved)

const open = computed(() => props.question.state === 'open')
const heading = computed(() => {
  const { state, blocking } = props.question
  if (state !== 'open') return t.value.questions.state[state]
  return blocking ? `${t.value.question} · ${t.value.questions.blocking}` : t.value.question
})
const subject = computed(() => subjectOf(props.question, messages.value))
/** Der Text galt einer früheren Fassung: Er geht erst hinaus, wenn der Nutzer ihn ändert oder ausdrücklich behält. */
const outdated = computed(() => !!own.value.trim() && props.ownFor !== props.question.version)
const chosen = ref(own.value.trim() && !outdated.value ? OWN : '')
/** Seit hier jemand antwortet, hat der Agent die Frage geändert. */
const changed = ref(false)
// Was zur vorigen Fassung gewählt war, gilt der neuen nicht; geschriebener Text bleibt.
watch(
  () => props.question.version,
  () => {
    changed.value = !!chosen.value || !!own.value.trim()
    chosen.value = ''
  }
)
const choices = computed(() => {
  const { options, recommendedId } = props.question
  if (!options) return []
  const offered = options.map(({ id, label, description }) => ({
    ...{ value: id, label },
    ...(description && { detail: description }),
    ...(id === recommendedId && { recommended: true })
  }))
  return props.permitted ? [...offered, { value: OWN, label: t.value.ownAnswer }] : offered
})
const writes = computed(() => !choices.value.length || chosen.value === OWN)
const given = computed<GivenAnswer | undefined>(() => {
  if (!writes.value) return chosen.value ? { action: 'option', optionId: chosen.value } : undefined
  const text = own.value.trim()
  return text && !outdated.value ? { action: 'own', text } : undefined
})
const settled = computed(() => {
  const { answer: valid, options } = props.question
  return valid?.text ?? options?.find(({ id }) => id === valid?.optionId)?.label
})
/** Der eigene Text galt nicht; nach der eigenen Antwort steht er als Antwort da. */
const unsent = computed(() => (!open.value && own.value.trim() && own.value.trim() !== settled.value ? own.value : ''))
const sendsAnswer = computed(() => !!underway.value && underway.value !== 'decline')
/** Was gerade nichts annimmt, sieht auch so aus; was unterwegs ist, bleibt lesbar. */
const dimmed = computed(() => (underway.value ? undefined : 'disabled:opacity-40'))
const inert = computed(() => props.locked || waiting.value || !!underway.value)

async function submit(answered: GivenAnswer | undefined): Promise<void> {
  if (!answered || inert.value) return
  const wrote = own.value
  changed.value = false
  if ((await answer(props.question, answered)) && answered.action === 'own' && own.value === wrote) own.value = ''
}
/** Ein Problem gilt der offenen Frage; danach zählt nur noch, dass jemand anderes schneller war. */
const shownProblem = computed(() =>
  (open.value && props.permitted) || problem.value === 'earlier' ? problem.value : undefined
)
let hadFocus = false
function left(event: FocusEvent): void {
  if (event.relatedTarget instanceof Node && !card.value?.$el.contains(event.relatedTarget)) hadFocus = false
}
// Der gedrückte Knopf oder das Feld ist weg: Der Fokus bleibt an der Karte, statt an den Anfang der Seite zu fallen.
watch([open, underway, () => props.question.version], async () => {
  await nextTick()
  if (document.activeElement === document.body && hadFocus) card.value?.$el.focus({ preventScroll: true })
})
function close(): void {
  own.value = ''
  emit('close')
}
</script>

<template>
  <AskCard
    ref="card"
    :label="`${t.question}: ${subject}`"
    :data-question="question.id"
    :data-open="open || undefined"
    @focusin="hadFocus = true"
    @focusout="left"
  >
    <template #title>{{ heading }}</template>
    <QuestionText :question="question" :subject="subject" />
    <QuestionOutcome v-if="!open" :hold="question.hold" :settled="settled" :unsent="unsent" />
    <template v-else>
      <ChoiceRows
        v-if="choices.length"
        v-model="chosen"
        :label="subject"
        :choices="choices"
        :disabled="!permitted || !!underway"
      />
      <p v-if="!permitted" class="note">{{ t.questions.right }}</p>
      <textarea
        v-else-if="writes"
        v-model="own"
        rows="3"
        :maxlength="MESSAGE_LIMIT"
        :aria-label="t.ownAnswer"
        :placeholder="choices.length ? undefined : t.ownAnswer"
        :readonly="!!underway"
      ></textarea>
    </template>
    <div v-if="open && permitted && (changed || outdated)" class="changed">
      <p role="alert">{{ t.questions.changed }}</p>
      <UButton v-if="outdated && writes" color="neutral" variant="soft" size="sm" @click="$emit('keep')">{{
        t.questions.keep
      }}</UButton>
    </div>
    <p v-if="shownProblem" class="problem" role="alert">{{ t.questions.problem[shownProblem] }}</p>
    <div v-if="!open" class="actions">
      <UButton color="neutral" variant="ghost" @click="close">{{ t.close }}</UButton>
    </div>
    <div v-else-if="permitted" class="actions">
      <UButton
        color="neutral"
        variant="ghost"
        :class="dimmed"
        :disabled="inert"
        :aria-busy="underway === 'decline'"
        @click="submit({ action: 'decline' })"
        >{{ underway === 'decline' ? t.sending : t.deny }}</UButton
      >
      <UButton :class="dimmed" :disabled="inert || !given" :aria-busy="sendsAnswer" @click="submit(given)">{{
        sendsAnswer ? t.sending : t.reply
      }}</UButton>
    </div>
  </AskCard>
</template>

<style scoped>
.note {
  margin: 10px 0 0;
  color: var(--muted);
  font-size: var(--text-s);
}

.problem {
  margin: 10px 0 0;
  color: var(--red);
}

.changed {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-top: 10px;
  color: var(--amber);
}

.changed p {
  margin: 0;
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
