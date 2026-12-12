<script setup lang="ts">
import { watch, useTemplateRef } from 'vue'
import { useMessages } from '../../composables/use-i18n'
import type { wikiTarget } from '../../preview/wiki-links'
import WikiIssue from './WikiIssue.vue'

const props = defineProps<{
  problems: [string, ReturnType<typeof wikiTarget>][]
  selected: string
  incomplete: boolean
  createFailed: boolean
  file: boolean
}>()
const emit = defineEmits<{ choose: [address: string, path: string]; create: [address: string] }>()
const t = useMessages()
const overview = useTemplateRef<HTMLElement>('overview')
watch(
  () => props.selected,
  (key) => {
    if (!key) return
    const row = overview.value?.querySelector<HTMLElement>('.selected')
    row?.focus()
  },
  { flush: 'post' }
)
</script>
<template>
  <details ref="overview" v-if="problems.length" class="wiki-issues" :open="!!selected">
    <summary>{{ t.files.markdown.issues }} ({{ problems.length }})</summary>
    <p v-if="incomplete">{{ t.files.markdown.incomplete }}</p>
    <p v-if="createFailed" role="alert">{{ t.files.markdown.createFailed }}</p>
    <WikiIssue
      v-for="[address, target] in problems"
      :key="address"
      :class="{ selected: selected === address }"
      :address="address"
      :target="target"
      :allow-create="!incomplete && file"
      @choose="(key, path) => emit('choose', key, path)"
      @create="emit('create', $event)"
    />
  </details>
</template>
<style scoped>
.wiki-issues {
  padding: 8px 12px;
  overflow-wrap: anywhere;
}
</style>
