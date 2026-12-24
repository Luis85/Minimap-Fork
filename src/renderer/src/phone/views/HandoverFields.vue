<script setup lang="ts">
/** Welche Teile einer Session der neue Chat bekommt (remote-control/11). Den Text dazu liest nur der Rechner. */
import type { HandoverParts } from '../../../../shared/sessions/session-handover'
import { useMessages } from '../../composables/use-i18n'

defineProps<{ title: string }>()
const parts = defineModel<HandoverParts>({ required: true })
const messages = useMessages()
const names: (keyof HandoverParts)[] = ['ask', 'latest', 'files']
</script>

<template>
  <fieldset class="field">
    <legend>{{ messages.nativeContinuation.fromSession.parts }}</legend>
    <p class="source">{{ title }}</p>
    <label v-for="part in names" :key="part" class="check">
      <input type="checkbox" :checked="parts[part]" @change="parts = { ...parts, [part]: !parts[part] }" />{{
        messages.nativeContinuation.fromSession.part[part]
      }}
    </label>
  </fieldset>
</template>

<style scoped>
.source {
  margin: 0;
  color: var(--muted);
  overflow-wrap: anywhere;
}

.check {
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 44px;
}
</style>
