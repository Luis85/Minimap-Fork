<script setup lang="ts">
/** Ein eigenes Blatt im Handyrahmen. Der native Dialog hält Fokus und Hintergrund getrennt. */
import { nextTick, useTemplateRef, watch } from 'vue'

defineProps<{ title: string; description?: string }>()
const open = defineModel<boolean>('open', { required: true })
const dialog = useTemplateRef<HTMLDialogElement>('dialog')
watch(
  open,
  async () => {
    await nextTick()
    if (open.value) dialog.value?.showModal()
    else dialog.value?.close()
  },
  { immediate: true }
)
</script>

<template>
  <dialog ref="dialog" :aria-label="title" class="sheet" @cancel.prevent="open = false" @click.self="open = false">
    <div class="flex max-h-[88dvh] flex-col rounded-t-2xl border border-default bg-default text-default">
      <header class="flex shrink-0 items-center gap-2 px-4 pt-3">
        <h2 class="min-w-0 flex-1 wrap-anywhere text-lg font-bold text-highlighted">{{ title }}</h2>
        <UButton color="neutral" variant="ghost" square icon="i-lucide-x" aria-label="Schließen" @click="open = false" />
      </header>
      <div class="min-h-0 overflow-y-auto overscroll-contain px-4 pt-1 pb-[max(16px,env(safe-area-inset-bottom))]">
        <p v-if="description" class="mb-3 text-muted">{{ description }}</p>
        <slot />
        <slot name="footer" />
      </div>
    </div>
  </dialog>
</template>

<style scoped>
.sheet {
  inset: auto 0 0;
  width: min(100%, 390px);
  max-width: 100%;
  margin: 0 auto;
  background: transparent;
  overflow-wrap: anywhere;
}
.sheet::backdrop {
  background: rgb(0 0 0 / 55%);
}
</style>
