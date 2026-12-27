<script setup lang="ts">
/** Ein Projekt zur Wahl: wie viele Chats dich dort brauchen, ob es zuletzt gewählt war und wie das Öffnen steht. */
import UButton from '@nuxt/ui/components/Button.vue'
import type { Component } from 'vue'
import { statusCountWord } from '../../../sessions/status'
import type { ProjectProblem } from '../../api/projects'
import { useRemoteText } from '../../composables/use-remote-text'
import RowButton from '../ui/RowButton.vue'

defineProps<{
  name: string
  icon: Component
  chosen: boolean
  waiting?: number
  /** Was dort steht, wenn dich nichts braucht. */
  calm: string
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
    <RowButton
      :title="name"
      :icon="icon"
      :aria-current="chosen || undefined"
      :disabled="disabled"
      @click="$emit('pick')"
    >
      <span v-if="opening" role="status">{{ t.projects.opening }}</span>
      <template v-else>
        <span v-if="waiting" class="font-semibold text-warning"
          >{{ waiting }} {{ statusCountWord('needs-you', waiting) }}</span
        >
        <span v-else>{{ calm }}</span>
        <span v-if="chosen">{{ t.projects.last }}</span>
      </template>
    </RowButton>
    <div v-if="problem && !opening" class="flex flex-wrap items-center gap-2 px-3 pb-2">
      <p role="alert" class="m-0 flex-1 text-sm text-error">{{ t.projects.problem[problem] }}</p>
      <UButton v-if="problem !== 'right'" variant="soft" :disabled="disabled" @click="$emit('pick')">{{
        t.retry
      }}</UButton>
    </div>
  </li>
</template>
