<script setup lang="ts">
/** Oben am geöffneten Pull Request: warum er auf dich wartet, daneben der eine Schritt dazu (remote-control/320). */
import { CircleAlert } from '@lucide/vue'

defineProps<{ text: string }>()
defineSlots<{ default?(): unknown }>()
</script>

<template>
  <div
    data-slot="need"
    class="mt-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-2 rounded-xl border border-solid border-default bg-elevated px-4 py-3"
  >
    <span class="flex min-w-0 items-center gap-2 font-semibold text-warning"
      ><CircleAlert class="size-5 flex-none" aria-hidden="true" />{{ text }}</span
    >
    <slot />
  </div>
</template>
