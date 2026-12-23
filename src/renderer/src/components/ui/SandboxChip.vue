<script setup lang="ts">
/** Der Chip „Sandbox“ (ADR 0048) neben jedem Namen eines Sandbox-Projekts. Er sagt, was es ist, kein Zustand: ohne Farbe. */
import { useMessages } from '../../composables/use-i18n'

const t = useMessages()
</script>

<template>
  <span class="sandbox-chip">{{ t.sandbox.chip }}</span>
</template>

<style scoped>
.sandbox-chip {
  display: inline-flex;
  flex: none;
  align-items: center;
  min-height: 18px;
  padding: 0 5px;
  color: var(--text);
  font-size: var(--text-s);
  font-weight: 400;
  letter-spacing: 0;
  white-space: nowrap;
  border: 1px solid var(--line-hover);
  border-radius: var(--radius-s);
}
</style>
