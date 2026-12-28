<script setup lang="ts">
/** Ein eigenes Blatt im Handyrahmen. Der native Dialog hält Fokus und Hintergrund getrennt. */
import { nextTick, ref, useTemplateRef, watch } from 'vue'
import { active, finished, position, task } from '../review'
import { useSwipe } from '../gestures'

defineProps<{ title: string; description?: string; testMenu?: boolean }>()
const help = ref(false)
const body = useTemplateRef<HTMLElement>('body')
const open = defineModel<boolean>('open', { required: true })
const dialog = useTemplateRef<HTMLDialogElement>('dialog')
const swipe = useSwipe(() => {
  open.value = false
})
watch(
  open,
  async () => {
    await nextTick()
    help.value = false
    if (open.value) {
      dialog.value?.showModal()
      if (body.value) body.value.scrollTop = 0
    } else dialog.value?.close()
  },
  { immediate: true }
)
</script>

<template>
  <dialog
    ref="dialog"
    v-on="testMenu ? {} : swipe"
    :aria-label="title"
    class="sheet"
    @cancel.prevent="open = false"
    @click.self="open = false"
  >
    <div class="flex max-h-[88dvh] flex-col rounded-t-2xl border border-default bg-default text-default">
      <header class="flex shrink-0 items-center gap-2 px-4 pt-3">
        <h2 class="min-w-0 flex-1 wrap-anywhere text-lg font-bold text-highlighted">{{ title }}</h2>
        <UButton
          v-if="!testMenu && active && task && !finished"
          variant="ghost"
          square
          icon="i-lucide-list-ordered"
          aria-label="Prüfhinweis"
          :aria-expanded="help"
          @click="
            help = !help;
            body?.scrollTo(0, 0)
          "
        />
        <UButton color="neutral" variant="ghost" square icon="i-lucide-x" aria-label="Schließen" @click="open = false" />
      </header>
      <div ref="body" class="min-h-0 overflow-y-auto overscroll-contain px-4 pt-1 pb-[max(16px,env(safe-area-inset-bottom))]">
        <aside v-if="help && active && task" class="mb-3 border-b border-dashed border-accented pb-2 text-sm text-primary">
          <strong>{{ active.id }} · Schritt {{ position + 1 }} von {{ active.steps.length }}</strong>
          <p>{{ task.goal }}</p>
          <details>
            <summary class="cursor-pointer py-3">Tipp anzeigen</summary>
            {{ task.hint }}
          </details>
        </aside>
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
  background: #0a0d13b8;
}
</style>
