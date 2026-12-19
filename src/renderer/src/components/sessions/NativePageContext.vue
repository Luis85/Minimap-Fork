<script setup lang="ts">
import { Eye, EyeOff } from '@lucide/vue'

defineProps<{
  label: string
  included: boolean
  actions: { key: string; title: string; prompt: string }[]
  words: { chip: string; include: string; exclude: string; quickActions: string }
  disabled: boolean
}>()
const emit = defineEmits<{ toggle: []; action: [prompt: string] }>()
</script>

<template>
  <div class="page-context">
    <button
      type="button"
      class="button quiet small page-chip"
      :class="{ excluded: !included }"
      :aria-pressed="included"
      :aria-label="(included ? words.exclude : words.include) + ' · ' + label"
      :title="label"
      @mousedown.prevent
      @click="emit('toggle')"
    >
      <Eye v-if="included" aria-hidden="true" /><EyeOff v-else aria-hidden="true" />
      <span class="truncate">{{ words.chip }} · <bdi>{{ label }}</bdi></span>
    </button>
    <div v-if="actions.length" class="quick-actions" role="group" :aria-label="words.quickActions">
      <button
        v-for="action in actions"
        :key="action.key"
        type="button"
        class="button quiet small quick-action"
        :disabled="disabled"
        @mousedown.prevent
        @click="emit('action', action.prompt)"
      >
        {{ action.title }}
      </button>
    </div>
  </div>
</template>

<style scoped>
.page-context {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px;
  min-width: 0;
  padding: 0 0 6px;
}

.page-chip {
  max-width: 100%;
  min-width: 0;
  color: var(--text);
}

.page-chip.excluded {
  color: var(--muted);
  text-decoration: line-through;
}

.page-chip :deep(svg) {
  flex: none;
  width: 14px;
  height: 14px;
}

.quick-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}

.quick-action {
  color: var(--muted);
}

.quick-action:hover:not(:disabled) {
  color: var(--text);
}
</style>
