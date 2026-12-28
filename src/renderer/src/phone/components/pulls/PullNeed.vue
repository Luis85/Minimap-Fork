<script setup lang="ts">
/** Oben an einem geöffneten Pull Request oder Feature: warum es auf dich wartet, daneben der eine Schritt dazu (remote-control/320). */
import { CircleAlert, CircleCheck } from '@lucide/vue'

defineProps<{
  text: string
  /** Nichts ist im Weg, es fehlt nur dein Schritt; das Zeichen ist dasselbe wie in der Liste. */
  ready?: boolean
}>()
defineSlots<{ default?(): unknown }>()
</script>

<template>
  <div
    data-slot="need"
    class="mt-2 flex flex-col gap-3 rounded-xl border border-solid border-default bg-elevated px-4 py-3"
  >
    <span class="flex min-w-0 items-center gap-2 font-semibold text-warning"
      ><component :is="ready ? CircleCheck : CircleAlert" class="size-5 flex-none" aria-hidden="true" />{{ text }}</span
    >
    <slot />
  </div>
</template>
