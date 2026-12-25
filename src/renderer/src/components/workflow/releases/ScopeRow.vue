<script setup lang="ts">
/**
 * Eine Zeile auf der Seite eines Releases, für Umfang, Risiken, Kriterien und Meldungen: Symbol, Kennung, Titel und rechts
 * Zustand oder Fortschritt. Gibt es das Ziel nicht, steht dort „nicht gefunden“.
 */
import { useMessages } from '../../../composables/use-i18n'
import AppIcon from '../../ui/AppIcon.vue'

defineProps<{
  icon?: 'layers' | 'board' | 'ticket' | undefined
  /** „alpha #04“ eines Tickets. */
  reference?: string | undefined
  title: string
  /** „Epic“ oder „Feature“ hinter dem Titel. */
  kind?: string
  /** Das Ziel gibt es nicht: mit Warnzeichen, und statt des Slots steht „nicht gefunden“ da. */
  missing?: boolean
  /** Mit Knopf zum Entfernen; so heißt die Zeile in seinem Namen „… entfernen“. */
  removable?: string | undefined
}>()
const emit = defineEmits<{ remove: [] }>()
defineSlots<{
  default?(): unknown
  /** Statt des Titels als Text, etwa ein Weg zum Ziel. */
  title?(): unknown
}>()
const t = useMessages()
</script>

<template>
  <div class="row">
    <AppIcon v-if="missing || icon" :name="missing ? 'warning' : icon!" class="kind-icon" />
    <span class="title">
      <span v-if="reference" class="reference">{{ reference }}</span>
      <slot name="title">
        <strong v-if="kind" :class="{ id: missing }">{{ title }}</strong>
        <span v-else>{{ title }}</span>
      </slot>
      <span v-if="kind" class="kind">{{ kind }}</span>
    </span>
    <span v-if="missing" class="quiet-badge">{{ t.workflow.releases.common.notFound }}</span>
    <slot v-else />
    <button
      v-if="removable !== undefined"
      type="button"
      class="icon-button"
      data-remove
      :aria-label="t.workflow.releases.common.remove(removable)"
      @click="emit('remove')"
    >
      <AppIcon name="close" />
    </button>
  </div>
</template>

<style scoped>
.row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 12px;
  min-height: 32px;
  padding: 4px 12px;
  font-size: var(--text-m);
}

.kind-icon {
  flex: none;
  width: 15px;
  height: 15px;
  color: var(--muted);
}

.icon-button .ui-icon {
  width: 14px;
  height: 14px;
}

.title {
  display: flex;
  flex: 1 1 200px;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 2px 8px;
  min-width: 0;
  overflow-wrap: anywhere;
}

.title strong {
  font-weight: 600;
}

.title strong.id {
  font-family: var(--mono);
  font-size: var(--text-s);
  font-weight: 400;
}

.kind,
.reference {
  color: var(--muted);
  font-size: var(--text-s);
}

.reference {
  font-family: var(--mono);
}
</style>
