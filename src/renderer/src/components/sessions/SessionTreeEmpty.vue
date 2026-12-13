<script setup lang="ts">
import { useTemplateRef } from 'vue'
import { useMessages } from '../../composables/use-i18n'
import { useSessionsStore } from '../../stores/sessions'
import { useStartupStore } from '../../stores/startup'
import AppIcon from '../ui/AppIcon.vue'

/** Der leere Session-Baum: ein Fehler beim Laden oder noch gar keine Session. */
const emit = defineEmits<{ 'new-session': [] }>()
const store = useSessionsStore()
/** Neue Session ist aus, solange Claude Code nicht bereit ist (app-rahmen/32). */
const startup = useStartupStore()
const t = useMessages()
/** Der Knopf eines leeren Baums („Neue Session“). */
const emptyAction = useTemplateRef<HTMLButtonElement>('emptyAction')

/** Setzt den Fokus auf den Knopf, wenn es einen bedienbaren gibt. */
function focusAction(): boolean {
  const button = emptyAction.value
  if (!button || button.disabled) return false
  button.focus()
  return true
}

defineExpose({ focusAction })
</script>

<template>
  <div v-if="store.failure" class="empty" role="alert">
    <p>{{ store.failure.text }}</p>
  </div>
  <div v-else-if="store.sessions" class="empty">
    <p>{{ t.sidebar.empty }}</p>
    <button
      ref="emptyAction"
      type="button"
      class="button quiet"
      :disabled="!!startup.sessionBlock"
      :title="startup.sessionBlockText"
      @click="emit('new-session')"
    >
      <AppIcon name="plus" /> {{ t.sidebar.newSession }}
    </button>
  </div>
</template>

<style scoped>
.empty {
  display: grid;
  justify-items: start;
  gap: 10px;
  padding: 6px 16px;
  color: var(--muted);
}

.empty p {
  margin: 0;
}
</style>
