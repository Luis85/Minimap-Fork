<script setup lang="ts">
import { computed } from 'vue'
import { usePhone } from '../../composables/use-phone'
import { useRemoteText } from '../../composables/use-remote-text'
import FilterChip from '../ui/FilterChip.vue'
const { inbox } = usePhone()
const t = useRemoteText()
const words = computed(() => t.value.chats.people)
const options = computed(() => [
  { value: 'sessions', name: words.value.sessions },
  { value: 'agents', name: words.value.agents }
])
</script>
<template>
  <div v-if="inbox.projects.value.length" class="px-3 py-1">
    <FilterChip
      always
      named
      :label="words.view"
      :value="inbox.byAgent.value ? 'agents' : 'sessions'"
      :options="options"
      @pick="inbox.byAgent.value = $event === 'agents'"
    />
  </div>
</template>
