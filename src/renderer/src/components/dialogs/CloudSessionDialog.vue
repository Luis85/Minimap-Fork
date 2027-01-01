<script setup lang="ts">
import { cloudTarget } from '../../sessions/cloud-target'
import { isCallRefusal } from '../../../../shared/cli-calls/types'
import { computed, ref, watch } from 'vue'
import { isCloudRequest, type CloudAction } from '../../../../shared/sessions/cloud'
import { useMessages } from '../../composables/use-i18n'
import { useCloudStart } from '../../composables/use-direct-start'
import AppIcon from '../ui/AppIcon.vue'
import ModalDialog from '../ui/ModalDialog.vue'

/** Eine getrennte Eingabe verhindert, dass ein lokaler Entwurf oder eine Vorlage beim Wechsel in die Cloud gelangt. */
const emit = defineEmits<{ cancel: []; opened: [] }>()
const t = useMessages()
const words = computed(() => t.value.sessionDialogs.cloud)
const start = useCloudStart()
const kind = ref<CloudAction['kind']>('codex-start')
const environment = ref('')
const branch = ref('')
const task = ref('')
const url = ref('')
const prompt = ref('')
const pending = ref(false)
const unknown = ref(false)
const refused = ref<string>()
watch(kind, () => {
  refused.value = undefined
})
const starts = computed(() => kind.value === 'codex-start' || kind.value === 'claude-start')
const attach = computed(() => kind.value === 'claude-attach')

const request = computed(() => ({
  cloud: cloudTarget(kind.value, {
    environment: environment.value,
    branch: branch.value,
    url: url.value,
    task: task.value
  }),
  instanceId: kind.value.startsWith('codex-') ? 'codex' : 'claude',
  prompt: starts.value ? prompt.value : ''
}))
const valid = computed(() => {
  const { instanceId, prompt, cloud } = request.value
  return isCloudRequest(instanceId, prompt, cloud)
})
const filled = computed(() => {
  if (attach.value) return !!url.value
  if (!starts.value) return !!task.value
  return !!prompt.value && (kind.value === 'claude-start' || (!!environment.value && !!branch.value))
})

async function submit() {
  if (pending.value || unknown.value || !valid.value) return
  refused.value = undefined
  pending.value = true
  const reply = await start(request.value).catch(() => undefined)
  pending.value = false
  // Die Antwort bestätigt nur das lokale Terminal. Fehlende Bestätigung löst keinen zweiten Versand aus.
  if (reply && 'value' in reply) emit('opened')
  else if (reply && reply.reason !== 'unavailable') {
    refused.value = isCallRefusal(reply.reason) ? t.value.failures.refusals[reply.reason] : words.value[reply.reason]
  } else unknown.value = true
}
</script>

<template>
  <ModalDialog
    class="modal-dialog form-dialog cloud-session"
    aria-labelledby="cloud-title"
    :busy="pending"
    @close="emit('cancel')"
  >
    <header class="dialog-heading">
      <h1 id="cloud-title">{{ words.title }}</h1>
      <button
        type="button"
        class="button quiet close"
        :disabled="pending"
        :aria-label="t.sessionDialogs.closeDialog"
        @click="emit('cancel')"
      >
        <AppIcon name="close" />
      </button>
    </header>
    <div class="cloud-fields">
      <label class="field">
        <span class="caption">{{ words.action }}</span>
        <select v-model="kind" autofocus :disabled="pending">
          <option value="codex-start">{{ words.codexStart }}</option>
          <option value="codex-status">{{ words.codexStatus }}</option>
          <option value="codex-diff">{{ words.codexDiff }}</option>
          <option value="claude-start">{{ words.claudeStart }}</option>
          <option value="claude-attach">{{ words.claudeAttach }}</option>
        </select>
      </label>
      <template v-if="kind === 'codex-start'">
        <label class="field">
          <span class="caption">{{ words.environment }}</span>
          <input v-model="environment" type="text" autocomplete="off" :readonly="pending" />
        </label>
        <label class="field">
          <span class="caption">{{ words.branch }}</span>
          <input v-model="branch" type="text" autocomplete="off" :readonly="pending" />
        </label>
      </template>
      <label v-if="starts" class="field">
        <span class="caption">{{ words.prompt }}</span>
        <textarea v-model="prompt" rows="4" :readonly="pending"></textarea>
      </label>
      <label v-else-if="attach" class="field">
        <span class="caption">{{ words.url }}</span>
        <input v-model="url" type="url" autocomplete="off" :readonly="pending" />
      </label>
      <label v-else class="field">
        <span class="caption">{{ words.task }}</span>
        <input v-model="task" type="text" autocomplete="off" :readonly="pending" />
      </label>
      <p class="hint">{{ words.transfer }}</p>
      <p v-if="starts" class="hint">{{ words.result }}</p>
      <p v-if="unknown" role="alert" class="error">{{ words.unknown }}</p>
      <p v-else-if="refused" role="alert" class="error">{{ refused }}</p>
      <p v-else-if="filled && !valid" role="status" class="error">{{ words.invalid }}</p>
    </div>
    <div class="actions">
      <button type="button" class="button quiet" :disabled="pending" @click="emit('cancel')">
        {{ t.sessionDialogs.cancel }}
      </button>
      <button type="button" class="button primary" :disabled="pending || unknown || !valid" @click="submit">
        {{ starts ? words.submit : attach ? words.attach : words.read }}
      </button>
    </div>
  </ModalDialog>
</template>

<style scoped>
.cloud-session {
  width: min(520px, calc(100vw - 24px));
}

.cloud-fields {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 10px;
  padding: 14px 16px;
}
</style>
