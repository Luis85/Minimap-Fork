<script setup lang="ts">
/**
 * Abschnitt *Endpunkt* der Gruppe „MCP-Server“ (mcp-server/02, Q3, Q9, Q10): Zustand als Wort mit Start, Stopp oder
 * neuem Versuch, die Adresse, solange er läuft, „Mit der App starten“, der Port (1024 bis 65535, nur gestoppt
 * änderbar) und die Zeile zum Kopieren des Tokens, unter Windows in der Form für PowerShell. „Token erneuern …“
 * fragt vorher und nennt, wie viele Verbindungen es trennt. Der Abschnitt hält keinen Stand außer dem Feld des Ports
 * und der Rückfrage; alles andere meldet er nach oben.
 */
import { computed, ref, useId, watch } from 'vue'
import AppIcon from '@src/renderer/src/components/ui/AppIcon.vue'
import ModalDialog from '@src/renderer/src/components/ui/ModalDialog.vue'
import { useMessages } from '@src/renderer/src/composables/use-i18n'
import type { Endpoint } from './daten'
import { useMcpTexts } from './texte'

const props = defineProps<{
  endpoint: Endpoint
  withApp: boolean
  port: number
  token: string
  /** Clients, die „Token erneuern“ trennt. */
  clients: number
  windows: boolean
  /** Die Rückfrage steht beim Erscheinen offen (Zustand des Clickdummys). */
  asking?: boolean
}>()
const emit = defineEmits<{
  start: []
  stop: []
  'update:withApp': [on: boolean]
  'update:port': [port: number]
  copy: [line: string]
  renew: []
}>()

const t = useMcpTexts()
const messages = useMessages()
const portId = useId()
const hintId = useId()
const asking = ref(props.asking ?? false)
const copied = ref(false)
const draft = ref(String(props.port))
watch(
  () => props.port,
  (port) => (draft.value = String(port))
)

const word = computed(() => {
  const states = t.value.endpoint.states
  return props.endpoint.kind === 'running' ? states.running(props.endpoint.port) : states[props.endpoint.kind]
})
const busy = computed(() => props.endpoint.kind === 'running' || props.endpoint.kind === 'starting')
const action = computed(() => {
  if (busy.value) return { label: t.value.endpoint.stop, run: () => emit('stop') }
  if (props.endpoint.kind === 'port-in-use') return { label: t.value.endpoint.retry, run: () => emit('start') }
  return { label: t.value.endpoint.start, run: () => emit('start') }
})
const valid = computed(() => /^\d+$/.test(draft.value) && +draft.value >= 1024 && +draft.value <= 65535)

/** Die Zeile zum Kopieren; gezeigt wird das Token gekürzt, kopiert wird es ganz. */
const line = (token: string): string =>
  props.windows ? `$env:MINIMAP_MCP_TOKEN = "${token}"` : `export MINIMAP_MCP_TOKEN=${token}`
const shown = computed(() => line(`${props.token.slice(0, 7)}${'•'.repeat(10)}`))

function commitPort(): void {
  if (valid.value && +draft.value !== props.port) emit('update:port', +draft.value)
}

function copy(): void {
  emit('copy', line(props.token))
  copied.value = true
  setTimeout(() => (copied.value = false), 1600)
}
</script>

<template>
  <div class="settings-fields endpoint">
    <div class="field">
      <span>{{ t.endpoint.state }}</span>
      <span class="control-row">
        <strong
          class="state"
          role="status"
          :data-state="endpoint.kind"
          :class="{ failed: endpoint.kind === 'port-in-use' }"
          >{{ word }}</strong
        >
        <button type="button" class="button" :disabled="endpoint.kind === 'starting'" @click="action.run()">
          {{ action.label }}
        </button>
      </span>
    </div>
    <div v-if="endpoint.kind === 'running'" class="field">
      <span>{{ t.endpoint.address }}</span>
      <code class="value">http://127.0.0.1:{{ endpoint.port }}</code>
    </div>
    <label class="check"
      ><input
        type="checkbox"
        name="mcp-with-app"
        :checked="withApp"
        @change="emit('update:withApp', ($event.target as HTMLInputElement).checked)"
      />{{ t.endpoint.withApp }}</label
    >
    <div class="field">
      <label :for="portId">{{ t.endpoint.port }}</label>
      <input
        :id="portId"
        v-model="draft"
        class="port"
        name="mcp-port"
        inputmode="numeric"
        :disabled="busy"
        :aria-invalid="!valid"
        :aria-describedby="valid ? undefined : hintId"
        @change="commitPort"
      />
    </div>
    <small v-if="!valid" :id="hintId" class="field-hint" role="status">{{ t.endpoint.portRange }}</small>
    <div class="token">
      <span>{{ t.endpoint.token }}</span>
      <code class="token-line">{{ shown }}</code>
      <span class="control-row">
        <button type="button" class="button" @click="copy">{{ copied ? t.endpoint.copied : t.endpoint.copy }}</button>
        <button type="button" class="button quiet" aria-haspopup="dialog" @click="asking = true">
          {{ t.endpoint.renew }}
        </button>
      </span>
    </div>
  </div>
  <ModalDialog
    v-if="asking"
    v-slot="{ close, answer }"
    once
    class="modal-dialog question-dialog renew-dialog"
    role="alertdialog"
    aria-labelledby="renew-dialog-title"
    @close="asking = false"
  >
    <header class="dialog-heading">
      <h1 id="renew-dialog-title">{{ t.renew.title(clients) }}</h1>
      <button type="button" class="button quiet close" :aria-label="messages.sessionDialogs.closeDialog" @click="close">
        <AppIcon name="close" />
      </button>
    </header>
    <div class="actions">
      <button type="button" class="button quiet" autofocus @click="close">{{ t.renew.cancel }}</button>
      <button type="button" class="button danger" @click="answer(() => ((asking = false), emit('renew')))">
        {{ t.renew.confirm }}
      </button>
    </div>
  </ModalDialog>
</template>

<style scoped>
.field {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 6px 12px;
  min-height: 34px;
}

.state {
  font-weight: 600;
}

.state[data-state='starting'],
.state[data-state='off'],
.state[data-state='stopped'] {
  color: var(--muted);
}

.state.failed {
  color: var(--red);
}

.value,
.token-line {
  font: var(--text-s) var(--mono);
  overflow-wrap: anywhere;
  user-select: text;
}

.port {
  width: 10ch;
  margin: 0;
  font-variant-numeric: tabular-nums;
}

.field-hint {
  justify-self: end;
  color: var(--red);
}

/* Die Zeile zum Kopieren steht über ihren Knöpfen: Sie ist zu lang für eine Spalte rechts. */
.token {
  display: grid;
  gap: 6px;
}

.token-line {
  padding: 8px 10px;
  background: var(--inset);
  border: 1px solid var(--line);
  border-radius: var(--radius-m);
}

.renew-dialog {
  width: min(440px, calc(100vw - 24px));
}
</style>
