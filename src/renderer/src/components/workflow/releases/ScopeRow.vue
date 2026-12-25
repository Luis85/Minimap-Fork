<script setup lang="ts">
/** Eine Zeile im Umfang auf der Seite eines Releases: Symbol, Kennung, Titel und rechts Zustand oder Fortschritt. */
import AppIcon from '../../ui/AppIcon.vue'

defineProps<{
  icon?: 'layers' | 'board' | 'ticket' | 'warning' | undefined
  /** „alpha #04“ eines Tickets. */
  reference?: string | undefined
  title: string
  /** „Epic“ oder „Feature“ hinter dem Titel. */
  kind?: string
  /** Statt eines Titels steht die Kennung da, weil es das Ziel nicht gibt. */
  missing?: boolean
}>()
defineSlots<{
  default(): unknown
  /** Statt des Titels als Text, etwa ein Weg zum Ziel. */
  title?(): unknown
}>()
</script>

<template>
  <div class="row">
    <AppIcon v-if="icon" :name="icon" class="kind-icon" />
    <span class="title">
      <span v-if="reference" class="reference">{{ reference }}</span>
      <slot name="title">
        <strong v-if="kind" :class="{ id: missing }">{{ title }}</strong>
        <span v-else>{{ title }}</span>
      </slot>
      <span v-if="kind" class="kind">{{ kind }}</span>
    </span>
    <slot />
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
