<script setup lang="ts">
/** Ein Projekt zur Wahl: ob es zuletzt gewählt war, wie viele Chats dich dort brauchen und wie das Öffnen steht. */
import { Check } from '@lucide/vue'
import { statusCountWord } from '../../../sessions/status'
import type { ProjectProblem } from '../../api/projects'
import { useRemoteText } from '../../composables/use-remote-text'

defineProps<{
  name: string
  chosen: boolean
  waiting?: number
  disabled: boolean
  /** Der Rechner öffnet es gerade. */
  opening?: boolean
  /** Warum es zu blieb. */
  problem?: ProjectProblem | undefined
}>()
defineEmits<{ pick: [] }>()
const t = useRemoteText()
</script>

<template>
  <li>
    <button
      type="button"
      class="row-button"
      :aria-current="chosen || undefined"
      :disabled="disabled"
      @click="$emit('pick')"
    >
      <span class="row-title">{{ name }}</span>
      <span v-if="waiting" class="status-label status-needs-you"
        ><span class="status-dot" /><span class="status-word"
          >{{ waiting }} {{ statusCountWord('needs-you', waiting) }}</span
        ></span
      >
      <Check v-if="chosen" class="chosen" :size="18" aria-hidden="true" />
    </button>
    <p v-if="opening" role="status">{{ t.projects.opening }}</p>
    <template v-else-if="problem">
      <p role="alert">{{ t.projects.problem[problem] }}</p>
      <button v-if="problem !== 'right'" type="button" class="button quiet" :disabled="disabled" @click="$emit('pick')">
        {{ t.retry }}
      </button>
    </template>
  </li>
</template>

<style scoped>
li .row-button {
  display: flex;
  gap: 12px;
  align-items: center;
  min-height: 48px;
}

.row-title {
  flex: 1;
  min-width: 0;
}

.status-label,
.chosen {
  flex: none;
}

.chosen {
  color: var(--accent);
}

p {
  margin: 0;
  padding-bottom: 11px;
  color: var(--muted);
}
</style>
