<script setup lang="ts">
/**
 * Ein Eintrag eines Profils im Block „Profile“ (cli-aufrufe/31, aus dem Clickdummy 30): Name, Flag, der Wert mit Shell
 * lesend darunter, die eine Zeile mit der Folge, wo eine Abweichung lockert (Q36: keine Rückfrage), Zustand oder Grund
 * als Wort, Bedienelement, „Entfernen“ und „Zurücksetzen“. Im festen Profil und ohne Weg (Ollama) nur lesend; „fest“
 * steht dann einmal am Profil.
 */
import { computed } from 'vue'
import { cliCallPath } from '../../../../shared/cli-calls/catalog'
import type { CliCallReason } from '../../../../shared/cli-calls/types'
import { useMessages } from '../../composables/use-i18n'
import { entryName } from '../../settings/call-view'
import {
  isUserRules,
  modesOf,
  profileEditor,
  rowState,
  valueText,
  type EntryLine,
  type ProfileRowView
} from '../../settings/profile-view'

export type ProfileValue = 'present' | 'absent' | { value: string }

const props = defineProps<{
  line: EntryLine
  pathId?: string | undefined
  /** Das ganze Profil ist fest: kein Wort je Zeile. */
  locked: boolean
  refused?: CliCallReason | 'unsaved' | undefined
}>()
const emit = defineEmits<{ save: [value: ProfileValue]; reset: [] }>()
const t = useMessages()
const words = computed(() => t.value.cliCalls.view)

const row = computed(() => props.line.row)
const label = computed(
  () => (t.value.cliCalls.entries as Record<string, string>)[row.value.label ?? row.value.entry] ?? row.value.entry
)
const flag = computed(() => {
  const entry = props.pathId
    ? cliCallPath(props.pathId)?.entries.find((item) => item.id === row.value.entry)
    : undefined
  return entry && entryName(entry)
})
const readOnly = computed(() => row.value.state === 'locked' || !props.pathId)
const editor = computed(() => profileEditor(row.value))
const absent = computed(() => row.value.value === 'absent')
const word = computed(() =>
  props.refused ? words.value.reasons[props.refused] : words.value.states[rowState(row.value)]
)

/** Der Wert als Text; Entferntes und Nutzerregeln als Wort. */
function shown(value: ProfileRowView['value']): string {
  if (isUserRules(value)) return words.value.userRules
  if (value === 'absent') return words.value.states.removed
  return valueText(value) ?? ''
}
const text = computed(() => shown(row.value.value))
/** Ein langer fester Wert (JSON der Sandbox) steht unter dem Namen statt rechts. */
const long = computed(() => text.value.length > 32)
const mode = computed(() => valueText(row.value.value) ?? '')
const modes = computed(() => (props.pathId ? modesOf(props.pathId, mode.value) : []))

function modeName(id: string): string {
  const dialog = t.value.sessionDialogs.newSession
  const names: Record<string, { name: string } | undefined> = props.pathId?.startsWith('antigravity.')
    ? dialog.geminiModes
    : dialog.permissionModes
  return names[id]?.name ?? (words.value.modes as Record<string, string>)[id] ?? id
}

const typed = (event: Event) => (event.target as HTMLInputElement | HTMLSelectElement).value
const checked = (event: Event) => (event.target as HTMLInputElement).checked
</script>

<template>
  <div
    class="settings-row call-profile-row"
    role="group"
    :aria-label="label"
    :data-entry="row.entry"
    :data-state="row.state"
  >
    <span class="settings-row-label">
      <span>{{ label }}</span>
      <code v-if="flag" class="call-name">{{ flag }}</code>
      <small v-if="line.shell" class="settings-row-scope call-profile-shell"
        >{{ words.withShell }}: <code>{{ shown(line.shell.value) }}</code></small
      >
      <small v-else-if="row.shell" class="settings-row-scope">{{ words.withShell }}</small>
      <small v-if="row.loosens" class="settings-row-scope settings-row-note" data-loosens>{{
        t.cliCalls.loosens[row.loosens]
      }}</small>
      <code v-if="readOnly && long" class="call-profile-value">{{ text }}</code>
    </span>
    <span class="settings-row-control call-profile-control">
      <span v-if="!locked" class="state" :class="{ error: refused }" role="status">{{ word }}</span>
      <template v-if="readOnly">
        <code v-if="!long" class="call-profile-value">{{ text }}</code>
      </template>
      <template v-else>
        <input
          v-if="editor === 'switch'"
          type="checkbox"
          :aria-label="label"
          :checked="row.value === 'present'"
          @change="emit('save', checked($event) ? 'present' : 'absent')"
        />
        <select
          v-else-if="editor === 'mode' && !absent"
          :aria-label="label"
          :value="mode"
          @change="emit('save', { value: typed($event) })"
        >
          <option v-for="id in modes" :key="id" :value="id">{{ modeName(id) }}</option>
        </select>
        <input
          v-else
          class="call-profile-input"
          :aria-label="label"
          :aria-invalid="refused ? 'true' : undefined"
          :disabled="absent"
          :value="absent || isUserRules(row.value) ? '' : valueText(row.value)"
          :placeholder="isUserRules(row.value) ? words.userRules : undefined"
          spellcheck="false"
          @change="emit('save', { value: typed($event) })"
        />
        <button
          v-if="editor !== 'switch' && !absent"
          class="button quiet"
          type="button"
          @click="emit('save', 'absent')"
        >
          {{ words.remove }}
        </button>
      </template>
      <button v-if="row.state === 'changed'" class="button quiet" type="button" @click="emit('reset')">
        {{ words.reset }}
      </button>
    </span>
  </div>
</template>

<style scoped>
/* Die Zeilen eines Profils rücken unter seinen Namen ein; die letzte trägt keine eigene Linie. */
.call-profile-row {
  padding-left: 16px;
}

.call-profile-row:last-child {
  border-bottom: 0;
}

.call-name {
  color: var(--muted);
  font: var(--text-s) / 1.4 var(--mono);
  font-weight: 400;
  overflow-wrap: anywhere;
}

.call-profile-shell code {
  font: var(--text-s) / 1.4 var(--mono);
  overflow-wrap: anywhere;
}

.call-profile-control {
  flex-wrap: wrap;
}

.call-profile-value {
  min-width: 0;
  font: var(--text-s) / 1.4 var(--mono);
  overflow-wrap: anywhere;
}

.settings-row-control .call-profile-value {
  text-align: right;
}

.call-profile-input {
  width: 220px;
  max-width: 100%;
  font: var(--text-s) / 1.4 var(--mono);
}
</style>
