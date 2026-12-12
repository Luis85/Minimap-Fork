<script setup lang="ts">
import { computed, ref, useId } from 'vue'
import { api } from '../../app/api'
import { useMessages } from '../../composables/use-i18n'
import ModalDialog from '../ui/ModalDialog.vue'
import type { PreviewArtifactResult } from '../../../../shared/agent-inbox/artifacts'
const props = defineProps<{ path: string; label: string }>()
const titleId = useId()
const text = useMessages()
const words = computed(() => text.value.inboxArtifacts)
const result = ref<PreviewArtifactResult>()
const busy = ref(false)
async function open() {
  if (busy.value) return
  busy.value = true
  result.value = await api.inboxArtifacts.preview({ path: props.path }).catch(() => ({ reason: 'failed' }) as const)
  busy.value = false
}
</script>
<template>
  <button
    class="button quiet reference truncate"
    type="button"
    :title="path"
    aria-haspopup="dialog"
    :aria-busy="busy"
    :aria-disabled="busy"
    @click="open"
  >
    {{ label }}
  </button>
  <ModalDialog
    v-if="result"
    class="modal-dialog artifact-preview"
    :aria-labelledby="titleId"
    return-focus
    @close="result = undefined"
  >
    <h1 :id="titleId">{{ label }}</h1>
    <p v-if="'reason' in result" role="alert">{{ words.errors[result.reason] }}</p>
    <template v-else>
      <pre tabindex="0" role="region" :aria-labelledby="titleId" v-if="result.value.text !== undefined">{{
        result.value.text
      }}</pre>
      <p v-else>{{ words.noPreview(result.value.size) }}</p>
    </template>
    <button class="button" type="button" @click="result = undefined">{{ words.close }}</button>
  </ModalDialog>
</template>
<style scoped>
.artifact-preview {
  padding: 16px;
  width: min(680px, calc(100vw - 24px));
}
h1 {
  font-size: var(--text-l);
  overflow-wrap: anywhere;
}
pre {
  user-select: text;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  max-height: 60vh;
  overflow: auto;
  overscroll-behavior: contain;
  background: var(--inset);
  padding: 10px;
  font: var(--text-m)/1.5 var(--mono);
}
.reference {
  max-width: 100%;
  font-size: var(--text-s);
}
</style>
