<script setup lang="ts">
import { computed, ref } from 'vue'
import { useMessages } from '../../composables/use-i18n'
import { useInboxChatWrites } from '../../stores/inbox-chat-writes'
import ModalDialog from '../ui/ModalDialog.vue'
import { artifactLimit, type CopyArtifactResult } from '../../../../shared/agent-inbox/artifacts'

const props = defineProps<{ threadId: string }>()
const emit = defineEmits<{ copied: [entry: { kind: 'artifact'; path: string }] }>()
const messages = useMessages()
const text = computed(() => messages.value.inboxArtifacts)
const writes = useInboxChatWrites()
const opened = ref(false)
const source = ref('')
const busy = ref(false)
const problem = ref<Extract<CopyArtifactResult, { reason: string }>['reason']>()
async function copy() {
  if (!source.value.trim() || busy.value) return
  busy.value = true
  const id = props.threadId
  const result = await writes.copyArtifact({ threadId: id, source: source.value.trim() })
  busy.value = false
  if (id !== props.threadId) return
  if ('reason' in result) {
    problem.value = result.reason
    return
  }
  emit('copied', result.value)
  source.value = ''
  opened.value = false
}
</script>
<template>
  <button
    type="button"
    class="button quiet"
    data-artifact
    aria-haspopup="dialog"
    @click="
      opened = true;
      problem = undefined
    "
  >
    {{ text.attach }}
  </button>
  <ModalDialog
    v-if="opened"
    class="modal-dialog copy-artifact"
    :busy="busy"
    aria-labelledby="copy-title"
    return-focus
    @keydown.stop
    @close="opened = false"
  >
    <h1 id="copy-title">{{ text.title }}</h1>
    <label>
      {{ text.source }} · {{ text.limit(artifactLimit / 1048576) }}
      <input
        autofocus
        data-artifact-path
        type="text"
        v-model="source"
        :disabled="busy"
        @keydown.enter.prevent.stop="copy"
      />
    </label>
    <p v-if="problem" role="alert">{{ text.errors[problem] }}</p>
    <footer class="control-row">
      <button class="button" type="button" :disabled="busy" @click="opened = false">{{ text.cancel }}</button>
      <button class="button primary" type="button" data-artifact-copy :disabled="busy || !source.trim()" @click="copy">
        {{ text.confirm }}
      </button>
    </footer>
  </ModalDialog>
</template>
<style scoped>
.copy-artifact {
  width: min(490px, calc(100vw - 24px));
  padding: 20px;
}
h1 {
  font-size: var(--text-l);
  margin: 0 0 16px;
}
label {
  display: grid;
  gap: 6px;
  min-width: 0;
  overflow-wrap: anywhere;
  color: var(--muted);
}
input {
  min-width: 0;
  padding: 9px;
  font: inherit;
  color: var(--text);
  background: var(--inset);
  border: 1px solid var(--field-line);
  border-radius: var(--radius-m);
}
footer {
  margin-top: 16px;
  flex-wrap: wrap;
  justify-content: flex-end;
}
p {
  color: var(--red);
}
</style>
