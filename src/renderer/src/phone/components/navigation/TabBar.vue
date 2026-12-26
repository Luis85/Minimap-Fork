<script setup lang="ts">
/**
 * Die Navigation am unteren Rand, immer sichtbar, Inbox und Pull Requests nur mit ihrer Erweiterung; an jedem Reiter
 * steht, wie viele darin dich brauchen.
 */
import UBadge from '@nuxt/ui/components/Badge.vue'
import { computed } from 'vue'
import { GitPullRequest, House, Inbox, MessageCircle, Settings } from '@lucide/vue'
import { statusCountWord } from '../../../sessions/status'
import { useRemoteText } from '../../composables/use-remote-text'
import { tabs, type Tab } from '../../route'

const props = defineProps<{
  tab: Tab
  waiting: Record<Exclude<Tab, 'home' | 'device'>, number>
  /** Was der Rechner anbietet. */
  offered: { inbox: boolean; pulls: boolean }
}>()
defineEmits<{ select: [tab: Tab] }>()
const t = useRemoteText()
const icons = { home: House, chats: MessageCircle, pulls: GitPullRequest, inbox: Inbox, device: Settings }
const waitingAt = (item: Tab): number => (item === 'home' || item === 'device' ? 0 : props.waiting[item])
const shown = computed(() => tabs.filter((item) => (item !== 'pulls' && item !== 'inbox') || props.offered[item]))
</script>

<template>
  <!-- Der Balken des iPhones braucht weniger, als es meldet: Die Reiter dürfen in den freien Rand darüber. -->
  <nav
    class="tabs flex-none border-t border-default px-1 pt-1 pb-[max(4px,calc(env(safe-area-inset-bottom)-12px))] low:py-0"
    :aria-label="t.title"
  >
    <div class="mx-auto flex max-w-xl">
      <button
        v-for="item in shown"
        :key="item"
        type="button"
        data-slot="tab"
        class="relative flex min-h-12 min-w-11 flex-auto cursor-pointer flex-col items-center justify-center gap-0.5 rounded-lg px-0.5 text-xs focus-visible:-outline-offset-2 active:bg-accented low:min-h-11 low:flex-row low:gap-1.5"
        :class="tab === item ? 'bg-primary/10 font-bold text-primary' : 'text-muted'"
        :aria-current="tab === item ? 'page' : undefined"
        @click="$emit('select', item)"
      >
        <component :is="icons[item]" class="size-5 flex-none" aria-hidden="true" />
        <span class="max-w-full truncate">{{ t.tabs[item] }}</span>
        <!-- Am Zeichen steht nur die Zahl; das Wort dazu wird vorgelesen und steht über der Liste. -->
        <UBadge
          v-if="waitingAt(item)"
          color="warning"
          size="sm"
          class="absolute top-0.5 left-[calc(50%+7px)] rounded-full low:static"
          >{{ waitingAt(item)
          }}<span class="sr-only">{{ ' ' }}{{ statusCountWord('needs-you', waitingAt(item)) }}</span></UBadge
        >
      </button>
    </div>
  </nav>
</template>
