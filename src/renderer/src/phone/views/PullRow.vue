<script setup lang="ts">
/** Eine Zeile der Liste: Titel, Frage des Autopiloten, gebaute Tickets, Nummer, Projekt, Zustände und letzte Änderung. */
import { computed, useTemplateRef } from 'vue'
import { pullNeedsYou, type RemotePull } from '../../../../shared/remote/pulls'
import { usePrMessages } from '../../composables/use-pr-messages'
import { askedQuestion } from '../asked-question'
import { useRemoteText } from '../composables/use-remote-text'
import { useRowFocus } from '../composables/use-view-focus'
import { pullNumber, stateWords } from '../pull-words'
import AgeWord from './AgeWord.vue'
import TicketProgress from './TicketProgress.vue'

const props = defineProps<{ pull: RemotePull }>()
const t = useRemoteText()
const messages = usePrMessages()
const question = computed(() => (props.pull.question ? askedQuestion(props.pull.question) : undefined))
/** Beim Autopiloten und unter „Zur Prüfung“ sagt die Gruppe schon, was die Stufe sagt. */
const states = computed(() => {
  const { stage, ...rest } = props.pull
  const told = rest.handover ? stage === 'in-development' : rest.review && !pullNeedsYou(rest) && stage === 'in-review'
  const shown = told ? { ...rest, stage: null } : props.pull
  return stateWords(shown, messages.value.pullRequests, t.value.pulls)
})
useRowFocus(useTemplateRef('button'), () => props.pull.id)
</script>

<template>
  <button ref="button" type="button" class="row-button">
    <span class="row-title">{{ pull.title }}</span>
    <span v-if="question" class="ask">{{ question.subject }}</span>
    <TicketProgress v-if="pull.progress" :progress="pull.progress" />
    <span class="row-meta">
      <span>{{ [pullNumber(pull), pull.project].filter(Boolean).join(' ') }}</span>
      <span v-for="word in states" :key="word.text" :class="{ bad: word.bad }">{{ word.text }}</span>
      <AgeWord v-if="pull.quietMs !== undefined" class="age" :ms="pull.quietMs" />
    </span>
  </button>
</template>

<style scoped>
.ask {
  display: -webkit-box;
  margin-top: 2px;
  overflow: hidden;
  font-size: var(--text-m);
  overflow-wrap: anywhere;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}
</style>
