<script setup lang="ts">
/** Was sich mit einer Zeile des Backlogs tun lässt, ohne sie zu öffnen (remote-control/318, 320). Was gerade nicht geht, fehlt; ohne Verbindung ist es gesperrt. */
import UButton from '@nuxt/ui/components/Button.vue'
import UDropdownMenu from '@nuxt/ui/components/DropdownMenu.vue'
import type { DropdownMenuItem } from '@nuxt/ui/components/DropdownMenu.vue'
import {
  ArrowUpToLine,
  Bot,
  BotOff,
  CornerDownRight,
  CornerLeftUp,
  Ellipsis,
  ExternalLink,
  MessageSquare
} from '@lucide/vue'
import { computed } from 'vue'
import type { RemotePull } from '../../../../../shared/remote/pulls'
import { useConnection } from '../../composables/use-connection'
import { useRemoteText } from '../../composables/use-remote-text'
import type { PullDeeds } from '../../pulls/pull-deeds'
import type { PullWays } from '../../pulls/pull-order'
import type { TreeSpot } from '../../tree-list'

const props = defineProps<{
  pull: RemotePull
  /** Wohin er sich in der eigenen Ordnung stellen lässt; fehlt, wo sie nicht gilt. */
  ways?: PullWays | undefined
  deeds: PullDeeds
}>()
const emit = defineEmits<{ move: [spot: TreeSpot]; nest: []; chat: []; hand: [move: 'give' | 'take-back'] }>()
const t = useRemoteText()
const { online } = useConnection()
const items = computed((): DropdownMenuItem[][] => {
  const { order, menu, openAt } = t.value.pulls
  const { first, nested = false, nestable = false } = props.ways ?? {}
  const { chat, hand } = props.deeds
  const { url, platform = 'github' } = props.pull
  const atComputer: DropdownMenuItem[][] = [
    [
      ...(chat ? [{ label: menu[chat], icon: MessageSquare, onSelect: () => emit('chat') }] : []),
      ...(hand === 'give' ? [{ label: t.value.autopilot.give, icon: Bot, onSelect: () => emit('hand', hand) }] : []),
      ...(hand === 'take-back' ? [{ label: menu.takeBack, icon: BotOff, onSelect: () => emit('hand', hand) }] : [])
    ],
    [
      ...(first === undefined
        ? []
        : [{ label: order.toTop, icon: ArrowUpToLine, onSelect: () => emit('move', { how: 'before', at: first }) }]),
      ...(nestable ? [{ label: order.choose, icon: CornerDownRight, onSelect: () => emit('nest') }] : []),
      ...(nested ? [{ label: order.free, icon: CornerLeftUp, onSelect: () => emit('move', { how: 'top' }) }] : [])
    ]
  ]
  const away = { icon: ExternalLink, external: true, rel: 'noreferrer', class: 'no-underline' }
  return [
    ...atComputer.map((group) => group.map((item) => ({ ...item, disabled: !online.value }))),
    url === undefined ? [] : [{ ...away, label: openAt[platform], to: url }]
  ].filter((group) => group.length)
})
</script>

<template>
  <UDropdownMenu v-if="items.length" :items="items" :content="{ align: 'end' }" :modal="false">
    <UButton
      class="mt-1.5 flex-none"
      :icon="Ellipsis"
      color="neutral"
      variant="ghost"
      square
      :aria-label="t.pulls.menu.name(pull.title)"
    />
  </UDropdownMenu>
</template>
