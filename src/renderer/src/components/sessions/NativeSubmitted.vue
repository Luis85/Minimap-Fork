<script setup lang="ts">
import { computed } from 'vue'
import type { NativeDraft } from '../../../../shared/contract/native'
import { entryInside, pathPlatformFor } from '../../../../shared/path-containment'
import { api } from '../../app/api'
import { useMessages } from '../../composables/use-i18n'
import { useOpenFile } from '../../composables/use-open-file'
import { referenceLabel } from '../../sessions/native-options'
import { useEnvironmentStore } from '../../stores/environment'
import AppIcon from '../ui/AppIcon.vue'

type Reference = NativeDraft['references'][number]
const props = defineProps<{ references: NativeDraft['references']; cwd?: string | undefined }>()
const messages = useMessages()
const open = useOpenFile()
const environment = useEnvironmentStore()
const folder = computed(() => {
  const root = environment.environment?.path
  return root && props.cwd ? entryInside(root, props.cwd, pathPlatformFor(api.host.id)) : undefined
})
function fileTarget(ref: Reference) {
  if (!('entry' in ref) || folder.value === undefined) return
  const path = folder.value ? folder.value + '/' + ref.entry : ref.entry
  if (ref.kind === 'lines') return { path, target: { line: ref.from } }
  if (ref.kind === 'review-line' && ref.side === 'source') return { path, target: { line: ref.line } }
  return { path, target: undefined }
}
function label(ref: Reference) {
  const name = referenceLabel(ref)
  if (ref.kind === 'skill' || ref.kind === 'attachment') return messages.value.nativeReferences[ref.kind] + ' · ' + name
  if (ref.kind === 'review-line') return messages.value.nativeChat.review[ref.side] + ' · ' + name
  if (ref.kind === 'quote') return messages.value.nativeChat.quoted + ' · ' + name
  return name
}
const items = computed(() => props.references.map((ref) => ({ label: label(ref), file: fileTarget(ref) })))
</script>

<template>
  <ul :aria-label="messages.nativeChat.submitted">
    <li v-for="(item, index) in items" :key="index">
      <button
        v-if="item.file"
        class="button quiet"
        type="button"
        :title="messages.nativeChat.previewFile + ' · ' + item.label"
        @click="open(item.file.path, item.file.target)"
      >
        <AppIcon name="file" />
        <span class="truncate">{{ item.label }}</span>
      </button>
      <span v-else class="truncate" :title="item.label">{{ item.label }}</span>
    </li>
  </ul>
</template>

<style scoped>
ul {
  list-style: none;
  padding: 0;
  display: flex;
  gap: 4px 10px;
  flex-wrap: wrap;
  justify-content: flex-end;
  margin: 4px 0 0;
  color: var(--muted);
  font-size: var(--text-s);
}
li,
button {
  max-width: 100%;
  min-width: 0;
  display: flex;
  align-items: center;
}
button {
  gap: 4px;
  min-height: 26px;
  padding: 2px 4px;
  color: var(--accent);
  font-size: inherit;
}
button :deep(svg) {
  flex: none;
  width: 14px;
  height: 14px;
}
</style>
