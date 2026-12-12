<script setup lang="ts">
import { defineAsyncComponent, ref } from 'vue'
import { useMessages } from '../../composables/use-i18n'
import AppIcon from '../ui/AppIcon.vue'

defineProps<{ path: string; text: string }>()
const emit = defineEmits<{ restore: [text: string] }>()
const dialog = ref(false)
const t = useMessages()
const DocumentHistory = defineAsyncComponent(() => import('./DocumentHistory.vue'))
</script>

<template>
  <button
    type="button"
    class="button quiet square document-history"
    :title="t.files.history.title"
    :aria-label="t.files.history.title"
    aria-haspopup="dialog"
    @click="dialog = true"
  >
    <AppIcon name="history" />
  </button>
  <Teleport v-if="dialog" to="body">
    <DocumentHistory :path="path" :text="text" @close="dialog = false" @restore="emit('restore', $event)" />
  </Teleport>
</template>
