<script setup lang="ts">
import type { NativeBlock } from '../../../../shared/sessions/native-blocks'
import MarkdownView from '../preview/MarkdownView.vue'

defineProps<{ block: Extract<NativeBlock, { type: 'code' }>; html: string | null | undefined }>()
</script>
<template>
  <header v-if="block.language || block.path">
    <span v-if="block.language" class="language">{{ block.language }}</span>
    <bdi v-if="block.path" class="path">{{ block.path }}</bdi>
  </header>
  <MarkdownView v-if="html" data-find-text :html="html" :context="{ profile: 'chat' }" />
  <pre v-else data-find-text><code>{{ block.code }}</code></pre>
</template>
<style scoped>
header {
  display: flex;
  align-items: center;
  gap: 8px;
  color: var(--muted);
  font-size: var(--text-s);
}
.path {
  font-family: var(--mono);
  overflow-wrap: anywhere;
}
pre {
  margin: 0;
  overflow-x: auto;
  font-family: var(--mono);
}
</style>
