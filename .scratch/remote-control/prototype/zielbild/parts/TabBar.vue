<script setup lang="ts">
/** Die Navigation am unteren Rand. Das Haus steht ganz links und über den vier Reitern (remote-control/208). */
import { computed } from 'vue'
import type { ViewId } from '../map'
import { counts, here, openTab, s } from '../store'

const tabs = computed(() =>
  (
    [
      { view: 'H1', label: 'Haus', icon: 'i-lucide-house' },
      { view: 'C1', label: 'Chats', icon: 'i-lucide-message-circle' },
      { view: 'I1', label: 'Inbox', icon: 'i-lucide-inbox' },
      { view: 'B1', label: 'Backlog', icon: 'i-lucide-git-pull-request' },
      { view: 'E1', label: 'Einstellungen', icon: 'i-lucide-settings' }
    ] as { view: ViewId; label: string; icon: string }[]
  ).filter(({ view }) => view !== 'I1' || !s.is.serverMode)
)
/** Der Reiter, unter dem man steht: der unterste Eintrag des Wegs. */
const current = computed(() => (s.way[0] ?? here.value).view[0])
const waiting = (view: ViewId): number => (view in counts.value ? counts.value[view as keyof typeof counts.value] : 0)
</script>

<template>
  <nav class="shrink-0 border-t border-default bg-default px-1 pt-1 pb-[max(4px,env(safe-area-inset-bottom))]" aria-label="Bereiche">
    <ul class="flex">
      <li v-for="tab in tabs" :key="tab.view" class="min-w-0 flex-auto">
        <button
          type="button"
          class="relative flex min-h-12 w-full touch-manipulation flex-col items-center justify-center gap-0.5 rounded-lg text-xs"
          :class="current === tab.view[0] ? 'bg-primary/10 font-bold text-primary' : 'text-muted'"
          :aria-current="current === tab.view[0] ? 'page' : undefined"
          :aria-label="[tab.label, waiting(tab.view) && `${waiting(tab.view)} brauchen dich`].filter(Boolean).join(', ')"
          :disabled="!s.project && tab.view !== 'H1'"
          @click="openTab(tab.view)"
        >
          <UIcon :name="tab.icon" class="size-5" />
          <span class="max-w-full truncate px-0.5">{{ tab.label }}</span>
          <UBadge v-if="waiting(tab.view)" color="warning" size="sm" class="absolute top-0.5 left-[calc(50%+7px)] rounded-full">{{
            waiting(tab.view)
          }}</UBadge>
        </button>
      </li>
    </ul>
  </nav>
</template>
