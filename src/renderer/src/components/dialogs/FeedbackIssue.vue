<script setup lang="ts">
/** Bestätigtes Issue mit dem Konto aus der Antwort, auch vor der Sicherung im Profil. */
import { computed, useTemplateRef } from 'vue'
import type { FeedbackAccount, FeedbackIssue } from '../../../../shared/feedback'
import { useMessages } from '../../composables/use-i18n'
import { useFeedbackStore } from '../../stores/feedback'

const props = defineProps<{ issue: FeedbackIssue; expected: FeedbackAccount; author: FeedbackAccount }>()
const feedback = useFeedbackStore()
const t = useMessages()
const notice = useTemplateRef('notice')
const link = useTemplateRef('link')
const differentAuthor = computed(() => {
  const { expected, author } = props
  if (author.login !== expected.login) return t.value.feedback.differentAuthor(expected.login, author.login)
  if (author.id !== expected.id) return t.value.feedback.differentAccount(author.login)
  return undefined
})

function focus() {
  if (differentAuthor.value || feedback.receipt) notice.value?.focus()
  else link.value?.focus()
}
defineExpose({ focus })
</script>

<template>
  <p ref="notice" class="issue" tabindex="-1" :role="differentAuthor ? 'alert' : undefined">
    <strong v-if="differentAuthor">{{ differentAuthor }}</strong>
    <a ref="link" :href="issue.url" @click.prevent="feedback.openIssue()">{{ t.feedback.issue }} #{{ issue.number }}</a>
  </p>
  <p v-if="feedback.receipt && !feedback.removed" role="alert">{{ t.feedback.receipt }}</p>
</template>

<style scoped>
p {
  margin: 0;
}

.issue {
  display: grid;
  gap: 4px;
}

a {
  justify-self: start;
  color: var(--accent);
  font-weight: 600;
}
</style>
