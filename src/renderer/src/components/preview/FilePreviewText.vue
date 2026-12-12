<script setup lang="ts">
import { computed, defineAsyncComponent, useTemplateRef, watch } from 'vue'
import { useMessages } from '../../composables/use-i18n'
import type { LineTarget } from '../../preview/line-target'
import type { MarkdownContext } from '../../preview/markdown-profile'
import FilePreviewCode from './FilePreviewCode.vue'
import LoadingNotice from '../ui/LoadingNotice.vue'
import MarkdownSplit from './MarkdownSplit.vue'
import MarkdownView from './MarkdownView.vue'

const MarkdownEditor = defineAsyncComponent(() => import('./MarkdownEditor.vue'))
const props = defineProps<{
  context: MarkdownContext
  editable: boolean
  text: string | undefined
  html: string | undefined
  pending: boolean
  markdownSource: boolean
  asMarkdown: boolean
}>()
const emit = defineEmits<{ input: [text: string] }>()
const t = useMessages()
const code = useTemplateRef('code')
const editor = useTemplateRef('editor')
let pendingJump: LineTarget | undefined
watch(editor, (ready) => {
  if (ready && pendingJump) ready.place(pendingJump)
  pendingJump = undefined
})
watch(
  () => props.markdownSource,
  (active) => {
    if (!active) pendingJump = undefined
  }
)
function place(target: LineTarget) {
  if (!props.markdownSource) return code.value?.place(target)
  if (editor.value) editor.value.place(target)
  else pendingJump = target
  return undefined
}
/**
 * Das Textfeld des Editors, damit die Vorschau beim Nachladen die Schreibmarke halten kann, und der
 * Sprung zur Zeile (terminal/60): ohne Editor `undefined`.
 */
const layout = useTemplateRef('layout')
defineExpose({
  splitReader: computed(() => layout.value?.reader ?? null),
  area: computed(() => code.value?.area ?? null),
  place,
  cursor: () => editor.value?.cursor()
})
</script>
<template>
  <MarkdownView
    v-if="asMarkdown && !markdownSource && html !== undefined"
    class="markdown"
    :html="html"
    :context="context"
  />
  <LoadingNotice
    v-else-if="asMarkdown && !markdownSource && pending"
    class="notice"
    :label="t.files.preview.rendering"
  />
  <FilePreviewCode
    v-else-if="!markdownSource"
    ref="code"
    :text="text"
    :html="html"
    :editable="editable"
    @input="emit('input', $event)"
  />
  <KeepAlive>
    <MarkdownSplit v-if="markdownSource && text !== undefined" ref="layout" :split="asMarkdown">
      <MarkdownEditor
        ref="editor"
        :path="context.path"
        :text="text"
        :editable="editable"
        @input="emit('input', $event)"
      />
      <template #reader>
        <MarkdownView v-if="html !== undefined" class="markdown" :html="html" :context="context" />
        <LoadingNotice v-else-if="pending" class="notice" :label="t.files.preview.rendering" />
        <pre v-else>{{ text }}</pre>
      </template>
    </MarkdownSplit>
  </KeepAlive>
</template>
<style scoped>
.markdown {
  padding: 16px clamp(16px, 4vw, 40px) 24px;
}
</style>
