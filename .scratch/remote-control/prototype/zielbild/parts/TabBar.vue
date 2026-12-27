<script setup lang="ts">
/** Die Navigation am unteren Rand. Das Haus steht ganz links und über den vier Reitern (remote-control/208). */
import { computed } from 'vue'
import type { ViewId } from '../map'
import { counts, here, openTab, s } from '../store'

/** Im Design-System nur den Beispielreiter wechseln. Der laufende Ablauf bleibt an seiner Stelle. */
const example = defineModel<ViewId>('example')
function choose(view: ViewId) {
  if (example.value) example.value = view
  else openTab(view)
}
const tabs = computed(() =>
  (
    [
      { view: 'H1', label: 'Haus', icon: 'i-lucide-house' },
      { view: 'C1', label: 'Chats', icon: 'i-lucide-message-circle' },
      { view: 'B1', label: 'Backlog', icon: 'i-lucide-git-pull-request' },
      { view: 'I1', label: 'Inbox', icon: 'i-lucide-inbox' },
      { view: 'E1', label: 'Einstellungen', icon: 'i-lucide-settings' }
    ] as { view: ViewId; label: string; icon: string }[]
  ).filter(
    ({ view }) => example.value || ((view !== 'I1' || !(s.is.serverMode || s.is.noInbox)) && (view !== 'B1' || !s.is.noBacklog))
  )
)
/** Der Reiter, unter dem man steht: der unterste Eintrag des Wegs. */
const current = computed(() => (example.value ?? (s.way[0] ?? here.value).view)[0])
const waiting = (view: ViewId): number => (view in counts.value ? counts.value[view as keyof typeof counts.value] : 0)
</script>

<template>
  <nav class="shrink-0 bg-default px-2 py-1" aria-label="Bereiche">
    <ul class="flex">
      <li v-for="tab in tabs" :key="tab.view" class="min-w-0 flex-1">
        <button
          type="button"
          class="relative flex h-12 w-full touch-manipulation items-center justify-center rounded-full"
          :class="current === tab.view[0] ? 'text-highlighted' : 'text-muted'"
          :title="tab.label"
          :aria-current="current === tab.view[0] ? 'page' : undefined"
          :aria-label="
            [tab.label, waiting(tab.view) && `${waiting(tab.view)} ${waiting(tab.view) === 1 ? 'braucht' : 'brauchen'} dich`]
              .filter(Boolean)
              .join(', ')
          "
          @click="choose(tab.view)"
        >
          <span
            class="tab-sign relative flex h-10 w-full max-w-[60px] items-center justify-center rounded-full"
            :class="current === tab.view[0] && 'bg-accented'"
          >
            <UIcon :name="tab.icon" class="size-[22px]" aria-hidden="true" />
            <UBadge
              v-if="waiting(tab.view)"
              color="warning"
              size="sm"
              class="absolute -top-1 right-0 rounded-full bg-warning px-1 text-inverted"
              >{{ waiting(tab.view) }}</UBadge
            >
          </span>
        </button>
      </li>
    </ul>
  </nav>
</template>

<style scoped>
@media (forced-colors: active) {
  [aria-current] .tab-sign {
    outline: 2px solid Highlight;
  }
}
@media (max-height: 430px) {
  nav {
    padding-block: 0;
  }
  button {
    height: 44px;
  }
}
</style>
