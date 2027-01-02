<script setup lang="ts">
/** Ein Eintrag im Menü eines Chats. Was gerade nicht geht, bleibt stehen und nennt den Grund. */
import type { Component } from 'vue'

defineProps<{
  title: string
  icon: Component
  /** Der Stand, etwa „08:00“. */
  state: string | undefined
  /** Warum es gerade nicht geht. */
  refused: string | undefined
}>()
defineEmits<{ run: [] }>()
</script>

<template>
  <button
    type="button"
    data-slot="way"
    class="flex min-h-11 w-full cursor-pointer items-center gap-3 border-0 bg-transparent px-0 py-1 text-left text-[15px] text-default aria-disabled:cursor-default"
    :aria-disabled="refused ? true : undefined"
    @click="refused || $emit('run')"
  >
    <component :is="icon" class="size-5 flex-none text-muted" aria-hidden="true" />
    <span class="min-w-0 flex-1" :class="{ 'text-muted': refused }">
      <span data-slot="way-title" class="wrap-anywhere">{{ title }}</span>
      <small v-if="refused" class="block text-xs">{{ refused }}</small>
    </span>
    <span v-if="state" class="max-w-[45%] truncate text-sm text-muted tabular-nums">{{ state }}</span>
  </button>
</template>
