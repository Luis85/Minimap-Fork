<script setup lang="ts">
/** Eine Zeile einer Liste: Titel, eine ruhige Zeile darunter, rechts ein Stand oder Pfeil. Die ganze Zeile öffnet. */
defineProps<{ title: string; icon?: string; plain?: boolean }>()
</script>

<template>
  <div class="flex items-stretch">
    <button
      type="button"
      class="flex min-h-14 min-w-0 flex-1 touch-manipulation items-center gap-3 rounded-lg px-3 py-2 text-left hover:bg-elevated active:bg-accented"
    >
      <UIcon v-if="icon" :name="icon" class="size-5 shrink-0 text-muted" />
      <span class="min-w-0 flex-1">
        <span class="line-clamp-2 font-semibold text-default">{{ title }}</span>
        <span v-if="$slots['default']" class="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm text-muted"
          ><slot
        /></span>
      </span>
      <slot name="end"><UIcon v-if="!plain" name="i-lucide-chevron-right" class="size-5 shrink-0 text-dimmed" /></slot>
    </button>
    <slot name="beside" />
  </div>
</template>
