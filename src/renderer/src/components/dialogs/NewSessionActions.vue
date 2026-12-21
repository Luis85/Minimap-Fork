<script setup lang="ts">
/**
 * Die Knopfleiste am Fuß des Dialogs „Neue Session“: optional „Zurücksetzen“,
 * „Abbrechen“ und „Starten“ mit Tastaturkürzel. Wartet ein Start mit `full` auf
 * seine Bestätigung, steht sie an Stelle der Knöpfe (cli-aufrufe/41).
 */
import { nextTick, useTemplateRef, watch } from 'vue'
import { useMessages } from '../../composables/use-i18n'
import FullConfirmation from '../sessions/FullConfirmation.vue'

const props = defineProps<{
  showReset: boolean
  preparing: boolean
  startBlocked: boolean
  startHint: string | undefined
  startLabel: string
  enterShortcut: string
  /** Ein Start mit `full` wartet auf seine Bestätigung; `fullLabel` benennt sie. */
  fullPending?: boolean
  fullLabel?: string
}>()
defineEmits<{ reset: []; cancel: []; submit: []; confirmFull: []; cancelFull: [] }>()

const t = useMessages()
const confirmation = useTemplateRef('confirmation')
watch(
  () => props.fullPending,
  async (pending) => {
    if (!pending) return
    await nextTick()
    confirmation.value?.focus()
  }
)
</script>

<template>
  <div v-if="fullPending" class="actions">
    <FullConfirmation
      ref="confirmation"
      class="full"
      :label="fullLabel ?? ''"
      @confirm="$emit('confirmFull')"
      @cancel="$emit('cancelFull')"
    />
  </div>
  <div v-else class="actions">
    <template v-if="showReset">
      <button
        type="button"
        class="button quiet reset"
        :title="t.sessionDialogs.newSession.resetHint"
        aria-describedby="new-session-reset-hint"
        @click="$emit('reset')"
      >
        {{ t.sessionDialogs.newSession.reset }}
      </button>
      <span id="new-session-reset-hint" class="visually-hidden">{{ t.sessionDialogs.newSession.resetHint }}</span>
    </template>
    <button type="button" class="button quiet" :disabled="preparing" @click="$emit('cancel')">
      {{ t.sessionDialogs.cancel }} <kbd>Esc</kbd>
    </button>
    <button
      type="button"
      class="button primary start"
      :disabled="startBlocked"
      :title="startHint"
      @click="$emit('submit')"
    >
      {{ startLabel }}
      <kbd>{{ enterShortcut }}</kbd>
    </button>
  </div>
</template>

<style scoped>
.reset {
  margin-right: auto;
}

.actions {
  flex-wrap: wrap;
}

.full {
  flex: 1;
  padding: 0;
}
</style>
