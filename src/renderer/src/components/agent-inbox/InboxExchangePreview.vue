<script setup lang="ts">
import { computed } from 'vue'
import type { ExchangeAction, ExchangeResult } from '../../../../shared/agent-inbox/exchange'
import { useMessages } from '../../composables/use-i18n'
import ModalDialog from '../ui/ModalDialog.vue'
const messages = useMessages()
const text = computed(() => messages.value.inboxExchange)
defineProps<{
  busy: boolean
  kind: ExchangeAction['kind']
  preview: Extract<ExchangeResult, { state: 'preview' }>
  profiles: boolean
  path: string
}>()
const emit = defineEmits<{ close: []; confirm: [] }>()
</script>
<template>
  <ModalDialog
    class="modal-dialog exchange-dialog"
    :busy="busy"
    aria-labelledby="exchange-title"
    return-focus
    @close="emit('close')"
  >
    <h1 id="exchange-title">{{ text.kinds[kind] }}</h1>
    <strong>{{ preview.title }}</strong>
    <p v-if="!profiles">{{ path }} · {{ text.messages(preview.messages) }}</p>
    <p v-if="kind === 'import'">{{ preview.conflict ? text.conflict : text.history }}</p>
    <p v-if="kind === 'activate'">{{ text.limited }}</p>
    <pre v-if="preview.role">{{ preview.role }}</pre>
    <footer class="control-row">
      <button class="button" type="button" :disabled="busy" @click="emit('close')">{{ text.cancel }}</button>
      <button class="button primary" type="button" data-confirm-exchange :disabled="busy" @click="emit('confirm')">
        {{ text.confirm }}
      </button>
    </footer>
  </ModalDialog>
</template>
<style scoped>
.exchange-dialog {
  width: min(520px, calc(100vw - 24px));
  padding: 20px;
  overflow-wrap: anywhere;
}
h1 {
  font-size: var(--text-l);
  margin: 0 0 16px;
}
pre {
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  max-height: 40vh;
  overflow: auto;
  user-select: text;
}
footer {
  justify-content: flex-end;
  margin-top: 16px;
}
</style>
