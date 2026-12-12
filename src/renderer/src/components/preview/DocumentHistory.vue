<script setup lang="ts">
import { computed, ref, onMounted, onScopeDispose, shallowRef } from 'vue'
import type { HistoryAction, LocalVersion } from '../../../../shared/markdown-history'
import { useMessages, currentLocale } from '../../composables/use-i18n'
import { useEditingStore } from '../../stores/editing'
import { useSettingsStore } from '../../stores/settings'
import ModalDialog from '../ui/ModalDialog.vue'
import AppIcon from '../ui/AppIcon.vue'

const props = defineProps<{ path: string; text: string }>()
const emit = defineEmits<{ restore: [text: string]; close: [] }>()
const t = useMessages()
const labels = computed(() => t.value.files.history)
const editing = useEditingStore()
const settings = useSettingsStore()
const policy = ref({ ...settings.values.markdownHistory })
const busy = ref(false)
const deleting = ref(false)
const name = ref('')
const entries = shallowRef<LocalVersion[]>([])
const selected = ref<string>()
const version = ref<string>()
/** Auch bei langen, anfangs gleichen Fassungen die erste Abweichung benennen. */
const difference = computed(() => {
  const saved = version.value
  if (saved === undefined || saved === props.text) return undefined
  let line = 1
  for (let i = 0; i < saved.length && saved[i] === props.text[i]; i++) if (saved[i] === '\n') line++
  return line
})
const error = ref<'unavailable' | 'missing' | 'full' | 'changed'>()
const dates = computed(() => new Intl.DateTimeFormat(currentLocale(), { dateStyle: 'medium', timeStyle: 'medium' }))
let requestId = 0
onScopeDispose(() => requestId++)

async function run(input: HistoryAction) {
  const request = ++requestId
  busy.value = true
  error.value = undefined
  deleting.value = false
  const result = await editing.history(input).catch(() => undefined)
  if (request !== requestId) return
  busy.value = false
  if (!result || 'reason' in result) {
    error.value = result?.reason ?? 'unavailable'
    return
  }
  entries.value = result.entries
  if (input.action === 'restore') {
    if (input.current !== props.text || result.text === undefined) {
      error.value = 'changed'
      return
    }
    emit('restore', result.text)
    emit('close')
    return
  }
  if (input.action === 'name') name.value = ''
  version.value = result.text
  selected.value = input.action === 'open' ? input.id : undefined
}

onMounted(() => void run({ action: 'list', path: props.path }))
function configure() {
  settings.set('markdownHistory', { ...policy.value })
  void run({ action: 'list', path: props.path })
}
</script>

<template>
  <ModalDialog class="modal-dialog version-dialog" :aria-label="labels.title" return-focus @close="emit('close')">
    <header>
      <h2>{{ labels.title }}</h2>
      <button
        class="button quiet square"
        type="button"
        :aria-label="t.sessionDialogs.closeDialog"
        @click="emit('close')"
      >
        <AppIcon name="close" />
      </button>
    </header>
    <p class="file">{{ path }}</p>
    <p v-if="error" class="version-error" role="alert">{{ labels[error] }}</p>
    <form class="version-save" @submit.prevent="run({ action: 'name', path, name: name.trim(), text })">
      <input
        v-model="name"
        class="version-name"
        :aria-label="labels.name"
        :placeholder="labels.name"
        required
        maxlength="100"
      />
      <button class="button" type="submit" :disabled="busy || !name.trim()">{{ labels.create }}</button>
    </form>
    <p v-if="busy" role="status">{{ labels.loading }}</p>
    <p v-else-if="!entries.length">{{ labels.empty }}</p>
    <div v-if="entries.length" class="versions">
      <button
        type="button"
        v-for="entry in entries"
        :key="entry.id"
        class="button quiet version-row"
        :aria-pressed="selected === entry.id"
        :disabled="busy"
        @click="run({ action: 'open', path, id: entry.id })"
      >
        <strong>{{ entry.name ?? labels[entry.kind] }}</strong>
        <span>{{ dates.format(entry.at) }}</span>
      </button>
    </div>
    <template v-if="selected && version !== undefined">
      <p v-if="difference">{{ labels.firstChange(difference) }}</p>
      <div class="comparison">
        <section>
          <strong>{{ labels.saved }}</strong>
          <pre tabindex="0">{{ version }}</pre>
        </section>
        <section>
          <strong>{{ labels.current }}</strong>
          <pre tabindex="0">{{ text }}</pre>
        </section>
      </div>
      <p>{{ version === text ? labels.identical : labels.safety }}</p>
      <div v-if="!deleting" class="actions">
        <button type="button" class="button version-delete" :disabled="busy" @click="deleting = true">
          {{ labels.remove }}
        </button>
        <button
          type="button"
          class="button primary version-restore"
          :disabled="busy || version === text"
          @click="run({ action: 'restore', path, id: selected, current: text })"
        >
          {{ labels.restore }}
        </button>
      </div>
      <div v-else class="actions">
        <span>{{ labels.confirm }}</span>
        <button type="button" class="button" @click="deleting = false">{{ t.files.editing.cancel }}</button>
        <button
          type="button"
          class="button danger confirm-remove"
          @click="run({ action: 'remove', path, id: selected })"
        >
          {{ labels.remove }}
        </button>
      </div>
    </template>
    <details>
      <summary>{{ labels.settings }}</summary>
      <form class="retention" @submit.prevent="configure">
        <label><input class="history-enabled" type="checkbox" v-model="policy.enabled" />{{ labels.enabled }}</label>
        <label>{{ labels.days }}<input type="number" required min="1" max="3650" v-model.number="policy.days" /></label>
        <label
          >{{ labels.perFile }}<input type="number" required min="1" max="500" v-model.number="policy.perFile"
        /></label>
        <label>{{ labels.mib }}<input type="number" required min="1" max="4096" v-model.number="policy.mib" /></label>
        <p>{{ labels.retention }}</p>
        <button class="button" type="submit" :disabled="busy">{{ labels.apply }}</button>
      </form>
    </details>
  </ModalDialog>
</template>

<style scoped>
.version-dialog[open] {
  width: min(800px, calc(100vw - 32px));
  max-height: 85vh;
  padding: 18px;
  overflow: auto;
  white-space: normal;
}
header,
form,
.actions,
.version-row {
  display: flex;
  gap: 8px;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
}
h2,
p {
  margin: 0 0 10px;
}
h2 {
  font-size: var(--text-l);
}
.file,
.version-row span {
  color: var(--muted);
  overflow-wrap: anywhere;
}
.version-name {
  flex: 1;
  min-width: 0;
}
.versions {
  margin-block: 12px;
  max-height: 22vh;
  overflow: auto;
  padding: 5px;
  border-block: 1px solid var(--line);
}
.version-row {
  width: 100%;
  text-align: left;
  overflow-wrap: anywhere;
  white-space: normal;
}
.version-row[aria-pressed='true'] {
  color: var(--accent);
  background: var(--selected);
}
.comparison {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(280px, 100%), 1fr));
  gap: 10px;
}
.comparison section {
  min-width: 0;
}
pre {
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  padding: 10px;
  background: var(--base);
  height: 22vh;
  overflow: auto;
  font: var(--text-s)/1.6 var(--mono);
}
details {
  margin-top: 16px;
}
summary {
  cursor: pointer;
}
.retention {
  margin-top: 10px;
}
label {
  display: flex;
  gap: 6px;
  align-items: center;
}
input[type='number'] {
  width: 6em;
}
.version-error {
  color: var(--red);
}
</style>
