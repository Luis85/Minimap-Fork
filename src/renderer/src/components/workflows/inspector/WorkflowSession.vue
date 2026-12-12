<script setup lang="ts">
import { computed } from 'vue'
import { useSessionsStore } from '../../../stores/sessions'
import { useMessages } from '../../../composables/use-i18n'
defineProps<{ session: string; name: string }>()
const emit = defineEmits<{ change: [name: string] }>()
const t = useMessages()
const labels = computed(() => t.value.workflows.canvas.fields)
const sessions = useSessionsStore()
</script>
<template>
  <label v-if="session === 'selected' || session === 'named'" class="field">
    <span class="caption">{{ labels.sessionName }}</span>
    <select
      v-if="session === 'selected'"
      :value="name"
      @change="emit('change', ($event.target as HTMLSelectElement).value)"
    >
      <option value="">{{ t.workflows.canvas.none }}</option>
      <option v-for="item in sessions.sessions" :key="item.id" :value="item.id">{{ item.title || item.id }}</option>
    </select>
    <input v-else :value="name" @change="emit('change', ($event.target as HTMLInputElement).value.trim())" />
  </label>
</template>
