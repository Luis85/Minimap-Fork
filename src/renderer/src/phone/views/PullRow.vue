<script setup lang="ts">
/** Eine Zeile der Liste: Titel, Frage des Autopiloten, gebaute Tickets, Nummer, Projekt, Zustände und letzte Änderung. */
import { computed, useTemplateRef } from 'vue'
import type { RemotePull } from '../../../../shared/remote/pulls'
import { usePrMessages } from '../../composables/use-pr-messages'
import { askedQuestion } from '../asked-question'
import { useRemoteText } from '../composables/use-remote-text'
import { useRowFocus } from '../composables/use-view-focus'
import { stateWords } from '../pull-words'
import AgeWord from './AgeWord.vue'

const props = defineProps<{ pull: RemotePull }>()
const t = useRemoteText()
const messages = usePrMessages()
const built = computed(() => props.pull.progress && t.value.pulls.built(props.pull.progress))
const question = computed(() => (props.pull.question ? askedQuestion(props.pull.question) : undefined))
useRowFocus(useTemplateRef('button'), () => props.pull.id)
</script>

<template>
  <button ref="button" type="button" class="row-button">
    <span class="row-title">{{ pull.title }}</span>
    <span v-if="question" class="ask">{{ question.subject }}</span>
    <span v-if="pull.progress" class="progress">
      <progress :value="pull.progress.built" :max="pull.progress.total" :aria-label="built" /><span
        aria-hidden="true"
        >{{ built }}</span
      >
    </span>
    <span class="row-meta">
      <span>{{ pull.number === undefined ? pull.project : `#${pull.number} ${pull.project}` }}</span>
      <span
        v-for="word in stateWords(pull, messages.pullRequests, t.pulls)"
        :key="word.text"
        :class="{ bad: word.bad }"
        >{{ word.text }}</span
      >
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

.progress {
  display: flex;
  gap: 10px;
  align-items: center;
  margin-top: 6px;
  font-size: var(--text-m);
  font-variant-numeric: tabular-nums;
}

progress {
  flex: 1;
  height: 4px;
  overflow: hidden;
  background: var(--line-strong);
  border: 0;
  border-radius: 2px;
  appearance: none;
}

progress::-webkit-progress-bar {
  background: var(--line-strong);
}

progress::-webkit-progress-value {
  background: var(--accent);
}

progress::-moz-progress-bar {
  background: var(--accent);
}
</style>
