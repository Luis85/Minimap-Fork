<script setup lang="ts">
/**
 * Eine Erweiterung in der Liste (erweiterungen/06): Schalter mit dem Namen (Q11), Kennung und Version, der Status als
 * Wort (Q11, Q22, Q23, Q7) und, wenn sie welche hat, ihre Einstellungen zum Aufklappen (Q18). Feste Kernteile, nicht
 * vertraute und im abgesicherten Start haben keinen Schalter. Rot ist nur „fehlgeschlagen“ (DESIGN.md: rot ist Fehler).
 */
import { computed, useId } from 'vue'
import { currentLanguage } from '@src/renderer/src/composables/use-i18n'
import { isEnabled, isSwitchable, localized, type ExtensionEntry } from './extension-view'
import ExtensionSettingsFields from './ExtensionSettingsFields.vue'
import { useExtensionTexts } from './texte'

const props = defineProps<{ entry: ExtensionEntry; open: boolean; developer?: boolean }>()
const emit = defineEmits<{
  toggle: [on: boolean]
  setting: [key: string, value: boolean | string | number]
  reload: []
  'update:open': [open: boolean]
}>()

const t = useExtensionTexts()
const statusId = useId()
const settingsId = useId()
const name = computed(() => localized(props.entry.name, currentLanguage()))

/** Der Status als Wort, bei einem Fehlschlag mit seinem Grund. */
const status = computed(() => {
  const { state } = props.entry
  const words = t.value.state
  switch (state.kind) {
    case 'needs':
      return words.needs(state.dependency)
    case 'failed':
      return `${words.failed} · ${t.value.reasons[state.reason]}`
    case 'safe-mode':
      return words.safeMode
    case 'fixed':
    case 'on':
      return words.on
    default:
      return words[state.kind]
  }
})
</script>

<template>
  <li class="extension-row" :data-extension="entry.id" :data-state="entry.state.kind">
    <div class="line">
      <label class="who">
        <input
          v-if="isSwitchable(entry.state)"
          type="checkbox"
          :name="`extension-${entry.id}`"
          :checked="isEnabled(entry.state)"
          :aria-describedby="statusId"
          @change="emit('toggle', ($event.target as HTMLInputElement).checked)"
        />
        <span v-else class="no-switch" aria-hidden="true" />
        <span class="names">
          <span class="name" :lang="name.lang">{{ name.text }}</span>
          <span class="meta">{{ entry.id }} · {{ entry.version }}</span>
        </span>
      </label>
      <span :id="statusId" class="state" :class="{ failed: entry.state.kind === 'failed' }">{{ status }}</span>
      <span class="actions">
        <button
          v-if="developer && entry.origin !== 'core'"
          type="button"
          class="button quiet"
          :aria-label="t.developer.reloadOf(name.text)"
          @click="emit('reload')"
        >
          {{ t.developer.reload }}
        </button>
        <button
          v-if="entry.settings?.length"
          type="button"
          class="button quiet"
          :aria-expanded="open"
          :aria-controls="settingsId"
          :aria-label="t.settingsOf(name.text)"
          @click="emit('update:open', !open)"
        >
          {{ t.settings }}
        </button>
      </span>
    </div>
    <ExtensionSettingsFields
      v-if="open && entry.settings"
      :id="settingsId"
      :extension-id="entry.id"
      :fields="entry.settings"
      @change="(key, value) => emit('setting', key, value)"
    />
  </li>
</template>

<style scoped>
/* Die Spalten setzt die Liste (SettingsExtensions.vue): So stehen Status und Knöpfe aller Zeilen untereinander. */
.extension-row,
.line {
  display: grid;
  grid-column: 1 / -1;
  grid-template-columns: subgrid;
}

.extension-row + .extension-row {
  border-top: 1px solid var(--line);
}

.line {
  align-items: center;
  row-gap: 4px;
  min-height: 44px;
  padding: 4px 0;
}

.extension-row > :deep(.extension-settings) {
  grid-column: 1 / -1;
}

.who {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}

/* Wo der Schalter fehlt, bleibt sein Platz: Die Namen stehen auf einer Kante. */
.who input {
  margin: 0;
}

.no-switch {
  flex-shrink: 0;
  width: 14px;
}

.names {
  display: grid;
  min-width: 0;
}

.name {
  font-weight: 600;
  overflow-wrap: anywhere;
}

.meta {
  color: var(--muted);
  font: var(--text-s) var(--mono);
  overflow-wrap: anywhere;
}

/* Ein langer Name einer Abhängigkeit bricht um, statt den Namen der Erweiterung zu verdrängen. */
.state {
  max-width: 28ch;
  color: var(--muted);
  text-align: right;
  overflow-wrap: anywhere;
}

.state.failed {
  color: var(--red);
}

.actions {
  display: flex;
  justify-content: flex-end;
  gap: 4px;
}

/* Schmal: die Knöpfe unter den Namen (die Liste hat dann zwei Spalten). */
@container (max-width: 520px) {
  .actions {
    grid-column: 1 / -1;
    justify-content: flex-start;
    padding-left: 24px;
  }

  .actions:empty {
    display: none;
  }
}
</style>
