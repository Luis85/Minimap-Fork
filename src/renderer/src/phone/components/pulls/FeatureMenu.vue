<script setup lang="ts">
/** Was sich mit einem Feature (remote-control/326) oder Epic (327) tun lässt, in der Liste und geöffnet. Was gerade nicht geht, fehlt; ohne Verbindung ist es gesperrt. */
import UButton from '@nuxt/ui/components/Button.vue'
import UDropdownMenu from '@nuxt/ui/components/DropdownMenu.vue'
import { ArrowUpToLine, Ellipsis, MessageSquare } from '@lucide/vue'
import { computed } from 'vue'
import type { RemoteEpic, RemoteFeature } from '../../../../../shared/remote/pulls'
import { useConnection } from '../../composables/use-connection'
import { usePhone } from '../../composables/use-phone'
import { useRemoteText } from '../../composables/use-remote-text'

const props = defineProps<{
  one: RemoteFeature | RemoteEpic
  /** Es lässt sich ordnen und steht noch nicht ganz oben. */
  rises: boolean
}>()
const emit = defineEmits<{ top: [] }>()
const t = useRemoteText()
const { online, device } = useConnection()
const { navigation } = usePhone()
const items = computed(() => {
  const { one } = props
  const begins = 'tickets' in one && device.value.start
  const disabled = !online.value
  return [
    ...(begins
      ? [{ label: t.value.pulls.menu.begin, icon: MessageSquare, disabled, onSelect: () => navigation.beginAt(one) }]
      : []),
    ...(props.rises
      ? [{ label: t.value.pulls.order.toTop, icon: ArrowUpToLine, disabled, onSelect: () => emit('top') }]
      : [])
  ]
})
</script>

<template>
  <UDropdownMenu v-if="items.length" :items="items" :content="{ align: 'end' }" :modal="false">
    <UButton
      class="flex-none"
      :icon="Ellipsis"
      color="neutral"
      variant="ghost"
      square
      :aria-label="t.pulls.menu.name(one.title)"
    />
  </UDropdownMenu>
</template>
