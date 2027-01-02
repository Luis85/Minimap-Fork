<script setup lang="ts">
/** Eine Nachricht als Markdown, für den App-Rahmen eingesetzt in `main.ts` (`composables/use-message-markdown.ts`). */
import { computed } from 'vue'
import { currentLanguage } from '../../composables/use-i18n'
import { renderMessageMarkdown } from '../../preview/markdown-message'
import MarkdownView from './MarkdownView.vue'

const props = defineProps<{ source: string }>()
const html = computed(() => renderMessageMarkdown(props.source, currentLanguage()))
</script>

<template>
  <MarkdownView v-if="html" :context="{ profile: 'inbox' }" :html="html" />
</template>
