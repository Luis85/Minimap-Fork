<script setup lang="ts">
/** Eine Zeile der Liste: Titel, Nummer, Projekt, Zustände und letzte Änderung. */
import type { RemotePull } from '../../../../shared/remote/pulls'
import { usePrMessages } from '../../composables/use-pr-messages'
import { useRemoteText } from '../composables/use-remote-text'
import { stateWords } from '../pull-words'
import AgeWord from './AgeWord.vue'

defineProps<{ pull: RemotePull }>()
const t = useRemoteText()
const messages = usePrMessages()
</script>

<template>
  <button type="button" class="row-button">
    <span class="row-title">{{ pull.title }}</span>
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
.bad {
  color: var(--red);
}

.age {
  margin-left: auto;
}
</style>
