<script setup lang="ts">
/** Eine Zeile einer Liste: Titel, eine ruhige Zeile darunter, rechts ein Stand oder Pfeil. Die ganze Zeile öffnet. */
defineEmits<{ click: [] }>()
defineProps<{
  title: string
  icon?: string
  plain?: boolean
  time?: string
  disabled?: boolean
  current?: boolean
  returnId?: string
}>()
</script>

<template>
  <div class="flex items-stretch">
    <button
      type="button"
      :data-return="returnId ?? title"
      :disabled="disabled"
      :aria-current="current ? 'step' : undefined"
      @click="$emit('click')"
      class="flex min-h-14 min-w-0 flex-1 touch-manipulation items-center gap-3 rounded-lg px-3 py-2 text-left"
    >
      <UIcon v-if="icon" :name="icon" class="size-5 shrink-0 text-muted" />
      <span class="min-w-0 flex-1">
        <span v-if="$slots['before']" class="block text-sm"><slot name="before" /></span>
        <span class="flex flex-wrap items-baseline justify-between gap-x-2">
          <span class="min-w-0 wrap-anywhere font-semibold text-default">{{ title }}</span>
          <span v-if="time" class="text-sm whitespace-nowrap text-muted">{{ time }}</span>
        </span>
        <span v-if="$slots['default']" class="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm text-muted"
          ><slot
        /></span>
      </span>
      <slot name="end"><UIcon v-if="!plain" name="i-lucide-chevron-right" class="size-5 shrink-0 text-dimmed" /></slot>
    </button>
    <slot name="beside" />
  </div>
</template>
