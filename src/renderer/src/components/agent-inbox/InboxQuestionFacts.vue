<script setup lang="ts">
import { useInboxLink } from '../../composables/use-inbox-references'
import { computed } from 'vue'
import type { InboxMessage } from '../../../../shared/agent-inbox/model'
import type { InboxReference } from '../../agent-inbox/threads'
import MarkdownView from '../preview/MarkdownView.vue'
import { renderMessageMarkdown } from '../../preview/markdown-message'
import { currentLanguage, useMessages } from '../../composables/use-i18n'
import InboxReferences from './InboxReferences.vue'

const props = defineProps<{ threadId: string; question?: InboxMessage['question']; references: InboxReference[] }>()
const emit = defineEmits<{ jump: [id: string] }>()
const t = useMessages()
const { follow, linkFailed } = useInboxLink(() => props.references, {
  threadId: () => props.threadId,
  to: (id) => emit('jump', id)
})
const description = computed(() =>
  [
    { label: t.value.inbox.questions.reason, text: props.question?.reason },
    { label: t.value.inbox.questions.recommendation, text: props.question?.recommendation },
    { label: t.value.inbox.questions.impact, text: props.question?.impact },
    { label: t.value.inbox.questions.waiting, text: props.question?.waiting?.join(', '), plain: true }
  ]
    .filter(({ text }) => Boolean(text))
    .map(({ label, text, plain }) => ({
      label,
      text,
      html: plain ? undefined : renderMessageMarkdown(text ?? '', currentLanguage())
    }))
)
const detailsVisible = computed(() => Boolean(description.value.length || props.references.length))
</script>

<template>
  <dl v-if="detailsVisible">
    <template v-for="fact in description" :key="fact.label">
      <dt>{{ fact.label }}</dt>
      <dd>
        <MarkdownView
          v-if="fact.html"
          :context="{ profile: 'inbox' }"
          :html="fact.html"
          @click.capture="follow"
        /><template v-else>{{ fact.text }}</template>
      </dd>
    </template>
    <template v-if="references.length">
      <dt>{{ t.inbox.questions.references }}</dt>
      <dd><InboxReferences :entries="references" /></dd>
    </template>
  </dl>
  <p v-if="linkFailed" role="status">{{ t.inbox.chatWrites.lost }}</p>
</template>

<style scoped>
dl {
  display: grid;
  grid-template-columns: max-content minmax(0, 1fr);
  gap: 4px 14px;
  margin: 10px 0;
}
dt {
  color: var(--muted);
}
dd :deep(.markdown-view > :first-child) {
  margin-top: 0;
}
dd :deep(.markdown-view > :last-child) {
  margin-bottom: 0;
}
dd {
  margin: 0;
  overflow-wrap: anywhere;
}
</style>
