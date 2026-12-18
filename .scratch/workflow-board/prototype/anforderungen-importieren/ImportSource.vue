<script setup lang="ts">
/** Die Quelle: gewählter Ordner, „Ordner wählen …“ (Ordnerdialog des Systems) und wie viel gelesen ist. */
import { computed } from 'vue'
import { useMessages } from '@src/renderer/src/composables/use-i18n'
import AppIcon from '@src/renderer/src/components/ui/AppIcon.vue'

defineProps<{ path: string | null; files: number | null; reading: boolean; disabled: boolean }>()
const emit = defineEmits<{ choose: [] }>()
const t = useMessages()
const words = computed(() => t.value.workflow.requirementsImport.source)
</script>

<template>
  <div class="field">
    <span class="caption">{{ words.label }}</span>
    <div class="import-source">
      <p class="import-path" :class="{ empty: !path }" :title="path ?? undefined">{{ path ?? words.none }}</p>
      <button type="button" class="button" :autofocus="!path" :disabled="disabled || reading" @click="emit('choose')">
        <AppIcon name="folder" /> {{ words.choose }}
      </button>
    </div>
    <small v-if="reading" class="import-state" role="status">
      <span class="spinner small" aria-hidden="true"></span>{{ words.reading }}
    </small>
    <small v-else-if="files !== null" class="import-state" role="status">{{ words.read(files) }}</small>
  </div>
</template>
