<script setup lang="ts">
/**
 * „Werte“ im Teil „Aufruf“ (cli-aufrufe/10, Q4): je Richtlinieneintrag des Wegs Name, Flag, Zustand als Wort
 * („Vorgabe“, „geändert“, „entfernt“), ändern, entfernen, „Zurücksetzen“; jede Änderung speichert sofort (Q21).
 * Darunter die festen Werte (Protokoll und von jedem Profil fest gesetzt „fest“, etwa der Modus auf `--bg` (Q28),
 * Werte je Aufruf „je Aufruf“), nur lesend: zugeklappt, auf einem Weg ohne einstellbaren Eintrag offen (Q19). Wo ein
 * Wert die Isolation lockert, steht genau eine Zeile mit der Folge; beim abgesicherten Modus der Satz, den die App
 * schon hat. Ein abgewiesener Wert behält seinen Grund als Wort, gespeichert wird nichts.
 */
import { computed, reactive, useId } from 'vue'
import { cliCallPath } from '../../../../shared/cli-calls/catalog'
import type { CallEntry, CallValue, CallValues } from '../../../../shared/cli-calls/types'
import { useMessages } from '../../composables/use-i18n'
import {
  editorOf,
  entryName,
  entryState,
  fixedState,
  looseningOf,
  settablePath,
  textOf
} from '../../settings/call-view'
import { useCliCallsStore } from '../../stores/cli-calls'

const props = defineProps<{ pathId: string; overrides: CallValues; locked: ReadonlySet<string> }>()
const t = useMessages()
const words = computed(() => t.value.cliCalls.view)
const store = useCliCallsStore()
const id = useId()
/** Der Grund je Eintrag, bis ein Wert gespeichert ist. */
const refused = reactive<Record<string, keyof typeof words.value.reasons>>({})

const path = computed(() => cliCallPath(props.pathId))
const entries = computed(() => path.value?.entries ?? [])
const readOnly = computed(() => !!path.value && !settablePath(path.value))
const policy = computed(() => entries.value.filter((entry) => entry.role === 'policy'))
const fixed = computed(() => entries.value.filter((entry) => entry.role !== 'policy' && entry.kind !== 'env'))

const label = (entry: CallEntry) => t.value.cliCalls.entries[entry.label]
const effective = (entry: CallEntry): CallValue => props.overrides[entry.id] ?? entry.default

/** Die Folge einer Lockerung, sonst beim abgesicherten Modus der Satz, den die App schon hat. */
function noteOf(entry: CallEntry, value: CallValue): string | undefined {
  const key = looseningOf(entry, props.overrides[entry.id])
  if (key) return words.value.consequences[key]
  return entry.label === 'safe-mode' && value === 'present' ? t.value.providerSettings.claudeSafeModeNote : undefined
}

/** Alles, was eine Zeile zeigt, vorab: die Vorlage bindet nur noch. */
const rows = computed(() =>
  policy.value.map((entry) => {
    const value = effective(entry)
    const reason = refused[entry.id]
    const state = entryState(props.overrides[entry.id])
    return {
      entry,
      label: label(entry),
      name: entryName(entry),
      note: noteOf(entry, value),
      state,
      word: reason ? words.value.reasons[reason] : words.value.states[state],
      error: reason !== undefined,
      editor: editorOf(entry),
      absent: value === 'absent',
      present: value === 'present',
      text: value === 'absent' ? '' : textOf(value),
      changed: props.overrides[entry.id] !== undefined
    }
  })
)

/** Die festen Werte mit Zustand; je Aufruf gesetzte Werte zeigen ihren Platzhalter. */
const fixedRows = computed(() =>
  fixed.value.map((entry) => {
    const state = fixedState(entry, props.locked)
    const value = fixedValue(entry)
    return {
      entry,
      label: label(entry),
      call: value ? entryName(entry) + ' ' + value : entryName(entry),
      state,
      word: words.value.states[state]
    }
  })
)

function fixedValue(entry: CallEntry): string {
  if (entry.role === 'call' || entry.perCall) return '<' + entry.id + '>'
  return typeof entry.default === 'object' ? textOf(entry.default) || "''" : ''
}

/** Ein Haken oder ein Text; Listen ändert der Teil nicht. */
async function save(entry: CallEntry, value: 'present' | 'absent' | { value: string }): Promise<void> {
  delete refused[entry.id]
  const same = JSON.stringify(value) === JSON.stringify(entry.default)
  const reply = same
    ? await store.reset({ scope: 'entry', path: props.pathId, entry: entry.id })
    : await store.setEntry(props.pathId, entry.id, value)
  if ('reason' in reply) refused[entry.id] = reply.reason
}

async function reset(entry: CallEntry): Promise<void> {
  delete refused[entry.id]
  const reply = await store.reset({ scope: 'entry', path: props.pathId, entry: entry.id })
  if ('reason' in reply) refused[entry.id] = reply.reason
}

const checked = (event: Event) => (event.target as HTMLInputElement).checked
const typed = (event: Event) => (event.target as HTMLInputElement).value
</script>

<template>
  <h2 v-if="rows.length || fixedRows.length" data-setting="call-values">{{ words.values }}</h2>
  <div
    v-for="row in rows"
    :key="row.entry.id"
    class="settings-row call-entry"
    role="group"
    :aria-labelledby="`${id}-${row.entry.id}`"
    :data-setting="`call-${row.entry.id}`"
    :data-state="row.state"
  >
    <span class="settings-row-label">
      <span :id="`${id}-${row.entry.id}`">{{ row.label }}</span>
      <code class="call-name">{{ row.name }}</code>
      <small v-if="row.note" class="settings-row-scope settings-row-note">{{ row.note }}</small>
    </span>
    <span class="settings-row-control call-entry-control">
      <span class="state" :class="{ error: row.error }" role="status">{{ row.word }}</span>
      <input
        v-if="row.editor === 'switch'"
        type="checkbox"
        :name="`call-${row.entry.id}`"
        :aria-label="row.label"
        :checked="row.present"
        @change="save(row.entry, checked($event) ? 'present' : 'absent')"
      />
      <input
        v-else-if="row.editor === 'boolean'"
        type="checkbox"
        :name="`call-${row.entry.id}`"
        :aria-label="row.label"
        :disabled="row.absent"
        :checked="row.text === 'true'"
        @change="save(row.entry, { value: checked($event) ? 'true' : 'false' })"
      />
      <input
        v-else
        class="call-value"
        :name="`call-${row.entry.id}`"
        :aria-label="row.label"
        :aria-invalid="row.error || undefined"
        :disabled="row.absent"
        :value="row.text"
        :placeholder="row.absent ? undefined : `''`"
        spellcheck="false"
        @change="save(row.entry, { value: typed($event) })"
      />
      <button
        v-if="row.editor !== 'switch' && !row.absent"
        class="button quiet"
        type="button"
        @click="save(row.entry, 'absent')"
      >
        {{ words.remove }}
      </button>
      <button v-if="row.changed" class="button quiet" type="button" @click="reset(row.entry)">
        {{ words.reset }}
      </button>
    </span>
  </div>

  <details v-if="fixedRows.length" class="call-fixed" :open="readOnly">
    <summary>{{ words.fixedValues }} · {{ fixedRows.length }}</summary>
    <ul>
      <li v-for="row in fixedRows" :key="row.entry.id">
        <span class="call-fixed-label">
          <span>{{ row.label }}</span>
          <code class="call-name">{{ row.call }}</code>
        </span>
        <span class="state" :data-state="row.state">{{ row.word }}</span>
      </li>
    </ul>
  </details>
</template>

<style scoped>
.call-name {
  color: var(--muted);
  font: var(--text-s) / 1.4 var(--mono);
  overflow-wrap: anywhere;
}

.call-entry-control {
  flex-wrap: wrap;
}

.call-value {
  width: 180px;
  max-width: 100%;
  font-family: var(--mono);
}

.call-fixed {
  margin-top: 10px;
}

.call-fixed summary {
  cursor: pointer;
  padding: 6px 0;
  color: var(--muted);
}

.call-fixed ul {
  display: grid;
  margin: 0;
  padding: 0;
  list-style: none;
}

.call-fixed li {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 4px 16px;
  padding: 6px 0;
  border-bottom: 1px solid var(--line);
}

.call-fixed-label {
  display: grid;
  gap: 2px;
  min-width: 0;
}

.call-fixed .state {
  flex-shrink: 0;
  color: var(--muted);
  font-size: var(--text-s);
}
</style>
