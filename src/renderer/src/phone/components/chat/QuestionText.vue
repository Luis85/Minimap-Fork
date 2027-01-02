<script setup lang="ts">
/** Was der Agent fragt (remote-control/431): die Frage und, wo es keine Auswahl ist, ihr Inhalt als Zeilen. */
import type { RemoteQuestion } from '../../../../../shared/remote/question'
import { isNamed } from '../../composables/use-question-subject'
import { useRemoteText } from '../../composables/use-remote-text'

defineProps<{ question: RemoteQuestion; subject: string }>()
const t = useRemoteText()
</script>

<template>
  <p class="subject">{{ subject }}</p>
  <ul v-if="question.outline" class="points">
    <li v-for="(line, index) in question.outline" :key="index" :class="{ under: line.depth }">{{ line.text }}</li>
  </ul>
  <p v-if="question.state === 'open' && !question.options" class="note">
    {{ isNamed(question) ? t.questions.onComputer : t.questions.answerThere }}
  </p>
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
</style>
