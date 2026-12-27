<script setup lang="ts">
/** Eine Zeile der Liste: Titel, darunter Projekt, Nummer, letzte Änderung, gebaute Tickets, Zustände und die Frage des Autopiloten. */
import { computed } from 'vue'
import { pullNeedsYou, type RemotePull } from '../../../../../shared/remote/pulls'
import { usePrMessages } from '../../../composables/use-pr-messages'
import { askedQuestion } from '../../pulls/asked-question'
import { useRemoteText } from '../../composables/use-remote-text'
import { laneOf } from '../../pulls/pull-list'
import { pullNumber, stateWords } from '../../pulls/pull-words'
import AgeWord from '../ui/AgeWord.vue'
import RowButton from '../ui/RowButton.vue'
import { pullLooks } from '../../state-looks'
import StateWord from '../ui/StateWord.vue'

const props = defineProps<{
  pull: RemotePull
  /** Keine Überschrift nennt, was mit ihm geschieht: Dann steht es in der Zeile. */
  stated?: boolean
  /** Keine Überschrift nennt das Projekt. */
  named?: boolean
}>()
const t = useRemoteText()
const messages = usePrMessages()
const question = computed(() => (props.pull.question ? askedQuestion(props.pull.question) : undefined))
const lane = computed(() => laneOf(props.pull))
/** Beim Autopiloten und unter „Zur Prüfung“ sagt die Gruppe schon, was die Stufe sagt. */
const states = computed(() => {
  const { stage, ...rest } = props.pull
  const told = rest.handover ? stage === 'in-development' : rest.review && !pullNeedsYou(rest) && stage === 'in-review'
  const shown = told ? { ...rest, stage: null } : props.pull
  return stateWords(shown, messages.value.pullRequests, t.value.pulls)
})
</script>

<template>
  <RowButton :title="pull.title" :row="pull.id" class="aria-[current]:bg-elevated">
    <span class="font-semibold wrap-anywhere">{{
      [named && pull.project, pullNumber(pull)].filter(Boolean).join(' ')
    }}</span>
    <AgeWord v-if="pull.quietMs !== undefined" :ms="pull.quietMs" />
    <StateWord v-if="stated && lane !== 'open'" :look="pullLooks[lane]" :text="t.pulls.lanes[lane]" />
    <span v-if="pull.progress" data-slot="progress">{{ t.pulls.built(pull.progress) }}</span>
    <template v-for="{ text, look } in states" :key="text"
      ><StateWord v-if="look" :look="look" :text="text" /><span v-else class="wrap-anywhere">{{ text }}</span></template
    >
    <span v-if="question" data-slot="row-asks" class="line-clamp-2 basis-full wrap-anywhere text-default">{{
      question.subject
    }}</span>
  </RowButton>
</template>
