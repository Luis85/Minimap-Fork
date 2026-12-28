<script setup lang="ts">
/** Was sich mit einem Feature tun lässt (remote-control/326), in der Liste und geöffnet. Was gerade nicht geht, fehlt. */
import UButton from '@nuxt/ui/components/Button.vue'
import UDropdownMenu from '@nuxt/ui/components/DropdownMenu.vue'
import { Ellipsis, MessageSquare } from '@lucide/vue'
import type { RemoteFeature } from '../../../../../shared/remote/pulls'
import { useConnection } from '../../composables/use-connection'
import { usePhone } from '../../composables/use-phone'
import { useRemoteText } from '../../composables/use-remote-text'

const props = defineProps<{ feature: RemoteFeature }>()
const t = useRemoteText()
const { online, device } = useConnection()
const { navigation } = usePhone()
</script>

<template>
  <UDropdownMenu
    v-if="device.start && online"
    :items="[{ label: t.pulls.menu.begin, icon: MessageSquare, onSelect: () => navigation.beginAt(props.feature) }]"
    :content="{ align: 'end' }"
    :modal="false"
  >
    <UButton
      class="flex-none"
      :icon="Ellipsis"
      color="neutral"
      variant="ghost"
      square
      :aria-label="t.pulls.menu.name(feature.title)"
    />
  </UDropdownMenu>
</template>
