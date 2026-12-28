<script setup lang="ts">
/** Was sich an einer Zeile des Backlogs ändern lässt, auch ohne Ziehen (remote-control/318). Was gerade nicht geht, fehlt. */
import UButton from '@nuxt/ui/components/Button.vue'
import UDropdownMenu from '@nuxt/ui/components/DropdownMenu.vue'
import type { DropdownMenuItem } from '@nuxt/ui/components/DropdownMenu.vue'
import { ArrowUpToLine, CornerDownRight, CornerLeftUp, Ellipsis } from '@lucide/vue'
import { computed } from 'vue'
import type { RemotePull } from '../../../../../shared/remote/pulls'
import { useRemoteText } from '../../composables/use-remote-text'
import type { PullWays } from '../../pulls/pull-order'
import type { TreeSpot } from '../../tree-list'

const props = defineProps<{ pull: RemotePull; ways: PullWays | undefined }>()
const emit = defineEmits<{ move: [spot: TreeSpot]; nest: [] }>()
const t = useRemoteText()
const items = computed((): DropdownMenuItem[] => {
  const { order } = t.value.pulls
  const { first, nested = false, nestable = false } = props.ways ?? {}
  return [
    ...(first === undefined
      ? []
      : [{ label: order.toTop, icon: ArrowUpToLine, onSelect: () => emit('move', { how: 'before', at: first }) }]),
    ...(nestable ? [{ label: order.choose, icon: CornerDownRight, onSelect: () => emit('nest') }] : []),
    ...(nested ? [{ label: order.free, icon: CornerLeftUp, onSelect: () => emit('move', { how: 'top' }) }] : [])
  ]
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
      :aria-label="t.pulls.order.menu(pull.title)"
    />
  </UDropdownMenu>
</template>
