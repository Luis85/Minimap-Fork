<script setup lang="ts">
/**
 * Die Navigation am unteren Rand, immer sichtbar, Inbox und Pull Requests nur mit ihrer Erweiterung; an jedem Reiter
 * steht, wie viele darin dich brauchen. Zu sehen sind nur Zeichen (remote-control/232); den Namen hören Vorleser.
 */
import UBadge from '@nuxt/ui/components/Badge.vue'
import { computed } from 'vue'
import { BotMessageSquare, GitPullRequest, House, Inbox, MessageCircle, Settings } from '@lucide/vue'
import { statusCountWord } from '../../../sessions/status'
import { useRemoteText } from '../../composables/use-remote-text'
import { tabs, type Tab } from '../../route'

const props = defineProps<{
  chatTab?: { agents: boolean; overview: boolean } | undefined
  tab: Tab
  waiting: Record<Exclude<Tab, 'home' | 'device'>, number>
  /** Was der Rechner anbietet. */
  offered: { inbox: boolean; pulls: boolean }
}>()
defineEmits<{ select: [tab: Tab] }>()
const t = useRemoteText()
const icons = computed(() => ({
  home: House,
  chats: props.chatTab?.agents ? BotMessageSquare : MessageCircle,
  pulls: GitPullRequest,
  inbox: Inbox,
  device: Settings
}))
const chatHint = computed(() => {
  const state = props.chatTab
  if (!state) return undefined
  const words = t.value.chats.people
  if (!state.overview) return words.openOverview(state.agents ? words.agents : words.sessions)
  return words.switchTo(state.agents ? words.sessions : words.agents)
})
const waitingAt = (item: Tab): number => (item === 'home' || item === 'device' ? 0 : props.waiting[item])
const shown = computed(() => tabs.filter((item) => (item !== 'pulls' && item !== 'inbox') || props.offered[item]))
</script>

<template>
  <!-- Der Balken des iPhones braucht weniger, als es meldet: Die Reiter dürfen in den freien Rand darüber. -->
  <nav
    class="tabs flex-none px-2 pt-1 pb-[max(4px,calc(env(safe-area-inset-bottom)-12px))] low:py-0"
    :aria-label="t.title"
  >
    <div class="mx-auto flex max-w-xl">
      <button
        v-for="item in shown"
        :key="item"
        type="button"
        data-slot="tab"
        class="group flex min-h-12 min-w-11 flex-1 cursor-pointer items-center justify-center rounded-full text-muted focus-visible:-outline-offset-2 aria-[current]:text-highlighted low:min-h-11"
        :title="item === 'chats' && chatHint ? chatHint : t.tabs[item]"
        :aria-description="item === 'chats' ? chatHint : undefined"
        :aria-current="tab === item ? 'page' : undefined"
        @click="$emit('select', item)"
      >
        <!-- Den Rand zeigt nur, wer mit eigenen Farben liest: Dort fehlt der Grund der Kapsel. -->
        <span
          class="relative grid h-10 w-15 max-w-full place-items-center rounded-full group-aria-[current]:border group-aria-[current]:border-transparent group-aria-[current]:bg-accented"
        >
          <component :is="icons[item]" :size="23" :stroke-width="tab === item ? 2.5 : 1.75" aria-hidden="true" />
          <span class="sr-only">{{ t.tabs[item] }}</span>
          <!-- Am Zeichen steht nur die Zahl; das Wort dazu wird vorgelesen und steht über der Liste. -->
          <UBadge
            v-if="waitingAt(item)"
            color="warning"
            size="sm"
            class="absolute top-0 left-[calc(50%+11px)] rounded-full"
            >{{ waitingAt(item)
            }}<span class="sr-only">{{ ' ' }}{{ statusCountWord('needs-you', waitingAt(item)) }}</span></UBadge
          >
        </span>
      </button>
    </div>
  </nav>
</template>
