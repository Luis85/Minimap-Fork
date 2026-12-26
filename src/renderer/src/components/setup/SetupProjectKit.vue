<script setup lang="ts">
import { computed } from 'vue'
import { KIT_FILE } from '../../../../shared/project-kit/head'
import { useMessages } from '../../composables/use-i18n'
import type { useProjectKit } from '../../composables/use-project-kit'
import { kitReason, kitWords, writeWord } from '../../setup/project-kit'

/**
 * Das Projekt-Kit in „Projekt einrichten …“ (geteilte-domaene/11, ADR 0055): der Zustand der Datei als Wort und die
 * Knöpfe, die erst den Diff zeigen (`SetupProjectKitDiff.vue`). „Einrichten“ des Dialogs schreibt die Datei nie mit.
 */
const props = defineProps<{ kit: ReturnType<typeof useProjectKit>; disabled: boolean }>()
const { status, failure, busy, ask } = props.kit
const t = useMessages()

const known = computed(() => (status.value && 'value' in status.value ? status.value.value : undefined))
const reasonWord = (reason: string) => kitReason(reason, t.value.agentReasons)
const words = computed(() => {
  if (known.value) return kitWords(known.value, t.value.setup.kit)
  return status.value && 'reason' in status.value ? reasonWord(status.value.reason) : ''
})
const failed = computed(() => (failure.value ? t.value.setup.kit.failed(reasonWord(failure.value)) : ''))
const blocked = computed(() => props.disabled || busy.value)
</script>

<template>
  <section v-if="words" class="project-kit" aria-labelledby="setup-project-kit">
    <header class="heading">
      <h2 id="setup-project-kit">{{ t.setup.kit.title }}</h2>
      <span class="state" :class="{ modified: known?.state === 'modified' }" role="status">{{ words }}</span>
    </header>
    <div class="file">
      <code>{{ KIT_FILE }}</code>
      <span v-if="known" class="control-row">
        <button
          v-if="known.writable"
          type="button"
          class="button"
          aria-haspopup="dialog"
          :disabled="blocked"
          @click="ask('write')"
        >
          {{ t.setup.kit.actions[writeWord(known)] }}
        </button>
        <button
          v-if="known.removable"
          type="button"
          class="button quiet"
          aria-haspopup="dialog"
          :disabled="blocked"
          @click="ask('remove')"
        >
          {{ t.setup.kit.actions.remove }}
        </button>
      </span>
    </div>
    <p v-if="failed" class="error" role="alert">{{ failed }}</p>
  </section>
</template>

<style scoped>
/* Wie eine Gruppe des Plans: eingelassene Fläche, Kopf mit dem Zustand rechts. */
.project-kit {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 12px 14px;
  background: var(--inset);
  border: 1px solid var(--line);
  border-radius: var(--radius-m);
}

.heading,
.file {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 4px 12px;
}

.heading h2 {
  margin: 0;
  color: var(--text);
  font-size: var(--text-base);
  font-weight: 650;
}

.state {
  color: var(--muted);
  font-size: var(--text-m);
}

/* „abweichend“ wartet auf den Nutzer, ist aber kein Fehler: Text statt Grau, ohne Farbe (wie MCP-Server). */
.state.modified {
  color: var(--text);
  font-weight: 600;
}

.file code {
  font: var(--text-s) var(--mono);
  overflow-wrap: anywhere;
}

.error {
  margin: 0;
  color: var(--red);
}
</style>
