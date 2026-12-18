<script setup lang="ts">
/**
 * Abschnitt *Im Projekt* der Gruppe „MCP-Server“ (mcp-server/02, Q11, Q13, Q19; Bau in 08): für die Umgebung des
 * Fensters je Datei der Zustand der eigenen Einträge als Wort und „Einrichten …“ oder „Entfernen …“. Beide öffnen
 * erst den Diff; geschrieben wird nach Bestätigung. Ein abweichender Eintrag wird nur ersetzt, wenn der Nutzer es im
 * Diff bestätigt. Ohne offenen Ordner steht nur eine kurze Zeile.
 */
import { computed, ref } from 'vue'
import AppIcon from '@src/renderer/src/components/ui/AppIcon.vue'
import DiffBody from '@src/renderer/src/components/ui/DiffBody.vue'
import ModalDialog from '@src/renderer/src/components/ui/ModalDialog.vue'
import { useMessages } from '@src/renderer/src/composables/use-i18n'
import { allAs, fileDiff, SHARED_SERVERS, type ProjectFile } from './daten'
import { useMcpTexts } from './texte'

const props = defineProps<{
  /** Der Name des Ordners; ohne ihn ist keiner offen. */
  folder: string | undefined
  file: ProjectFile | undefined
  /** Der Diff steht beim Erscheinen offen (Zustand des Clickdummys). */
  asking?: 'setup' | 'remove' | undefined
}>()
const emit = defineEmits<{ setUp: []; remove: [] }>()

const t = useMcpTexts()
const messages = useMessages()
const asking = ref(props.asking)

const states = computed(() => (props.file ? SHARED_SERVERS.map((server) => props.file!.entries[server]) : []))
const canSetUp = computed(() => states.value.some((state) => state !== 'configured'))
const canRemove = computed(() => props.file?.exists && states.value.some((state) => state !== 'missing'))
const modified = computed(() => states.value.includes('modified'))

const dialog = computed(() => {
  const file = props.file
  if (!file || !asking.value) return undefined
  const words = t.value.diff
  if (asking.value === 'remove')
    return {
      title: words.removeTitle(file.name),
      confirm: words.remove,
      danger: true,
      view: fileDiff(file, allAs('missing'))
    }
  const title = !file.exists
    ? words.createTitle(file.name)
    : modified.value
      ? words.replaceTitle
      : words.setUpTitle(file.name)
  return {
    title,
    confirm: modified.value ? words.replace : words.setUp,
    danger: modified.value,
    view: fileDiff(file, allAs('configured'))
  }
})

function confirm(): void {
  const kind = asking.value
  asking.value = undefined
  if (kind === 'remove') emit('remove')
  else emit('setUp')
}
</script>

<template>
  <p v-if="!file" class="settings-empty">{{ t.project.noFolder }}</p>
  <div v-else class="project" :data-file="file.name">
    <div class="file-head">
      <span class="file">
        <code>{{ file.name }}</code>
        <span v-if="!file.exists" class="no-file">{{ t.project.noFile }}</span>
      </span>
      <span class="control-row">
        <button v-if="canSetUp" type="button" class="button" aria-haspopup="dialog" @click="asking = 'setup'">
          {{ t.project.setUp }}
        </button>
        <button v-if="canRemove" type="button" class="button quiet" aria-haspopup="dialog" @click="asking = 'remove'">
          {{ t.project.remove }}
        </button>
      </span>
    </div>
    <ul class="entries">
      <li v-for="server in SHARED_SERVERS" :key="server" :data-entry-state="file.entries[server]">
        <code>minimap-{{ server }}</code>
        <span class="state" :class="{ modified: file.entries[server] === 'modified' }">{{
          t.project.states[file.entries[server]]
        }}</span>
      </li>
    </ul>
  </div>
  <ModalDialog
    v-if="dialog && file"
    v-slot="{ close, answer }"
    once
    class="modal-dialog question-dialog diff-dialog"
    role="alertdialog"
    aria-labelledby="mcp-diff-title"
    @close="asking = undefined"
  >
    <header class="dialog-heading">
      <div>
        <h1 id="mcp-diff-title">{{ dialog.title }}</h1>
        <p class="subtitle">
          <code>{{ folder }}/{{ file.name }}</code>
        </p>
      </div>
      <button type="button" class="button quiet close" :aria-label="messages.sessionDialogs.closeDialog" @click="close">
        <AppIcon name="close" />
      </button>
    </header>
    <DiffBody
      :label="t.diff.label"
      :view="dialog.view"
      :truncated="false"
      :failure="undefined"
      :words="{ binary: t.diff.binary, empty: t.diff.empty, truncated: t.diff.truncated }"
    />
    <div class="actions">
      <button type="button" class="button quiet" autofocus @click="close">{{ t.diff.cancel }}</button>
      <button type="button" class="button" :class="dialog.danger ? 'danger' : 'primary'" @click="answer(confirm)">
        {{ dialog.confirm }}
      </button>
    </div>
  </ModalDialog>
</template>

<style scoped>
.file-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 6px 12px;
  min-height: 34px;
}

.file {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 4px 10px;
}

.file code,
.entries code {
  font: var(--text-s) var(--mono);
}

.file code {
  color: var(--text);
  font-weight: 600;
}

.no-file {
  color: var(--muted);
}

.entries {
  margin: 4px 0 0;
  padding: 0;
  list-style: none;
  border-block: 1px solid var(--line);
}

.entries li {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 4px 12px;
  min-height: 36px;
  padding: 4px 0;
}

.entries li + li {
  border-top: 1px solid var(--line);
}

.state {
  color: var(--muted);
}

/* „abweichend“ wartet auf den Nutzer, ist aber kein Fehler: Text statt Grau, ohne Farbe. */
.state.modified {
  color: var(--text);
  font-weight: 600;
}

.diff-dialog {
  width: min(720px, calc(100vw - 24px));
}

.diff-dialog[open] {
  display: flex;
  flex-direction: column;
}

/* Lange Adressen brechen um, statt seitlich zu rollen. */
.diff-dialog :deep(.text) {
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

.diff-dialog :deep(.diff) {
  max-height: min(420px, 55vh);
  padding-bottom: 8px;
}

.subtitle code {
  font: var(--text-s) var(--mono);
}
</style>
