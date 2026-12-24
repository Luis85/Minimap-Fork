<script setup lang="ts">
/** „Speichern …“ auf der Seite eines Releases (D8): der Diff von Name, Zieldatum und Status in seiner Datei. */
import { computed } from 'vue'
import { useReleaseEditsStore } from '../../../stores/release-edits'
import ReleaseDiffDialog from './ReleaseDiffDialog.vue'

const props = defineProps<{ fileName: string }>()
const emit = defineEmits<{ close: [] }>()

const edits = useReleaseEditsStore()
const changes = computed(() => edits.changesOf(props.fileName))
</script>

<template>
  <ReleaseDiffDialog :changes="changes" @close="emit('close')" />
</template>
