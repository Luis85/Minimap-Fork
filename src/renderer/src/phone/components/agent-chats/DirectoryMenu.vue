<script setup lang="ts">
import { computed } from 'vue'
import UButton from '@nuxt/ui/components/Button.vue'
import UDropdownMenu from '@nuxt/ui/components/DropdownMenu.vue'
import type { DropdownMenuItem } from '@nuxt/ui/components/DropdownMenu.vue'
import { Ellipsis, Eye, EyeOff, Star, StarOff } from '@lucide/vue'
import { usePhone } from '../../composables/use-phone'
import { useRemoteText } from '../../composables/use-remote-text'
const props = defineProps<{ project: string; id: string; name: string; group?: boolean }>()
const { placement, arrange } = usePhone().inbox
const place = computed(() => placement(props.project, props.id))
const favorite = computed(() => place.value === 'favorite')
const t = useRemoteText()
const items = computed<DropdownMenuItem[]>(() => {
  const words = t.value.chats.people
  const hidden = place.value === 'hidden'
  const choices: DropdownMenuItem[] = []
  if (!hidden)
    choices.push({
      label: favorite.value ? words.unpin : words.pin,
      icon: favorite.value ? StarOff : Star,
      onSelect: () => arrange(props.project, props.id, favorite.value ? undefined : 'favorite')
    })
  if (!props.group)
    choices.push({
      label: hidden ? words.restore : words.hide,
      icon: hidden ? Eye : EyeOff,
      onSelect: () => arrange(props.project, props.id, hidden ? undefined : 'hidden')
    })
  return choices
})
</script>
<template>
  <UDropdownMenu :items="items" :content="{ align: 'end' }" :modal="false">
    <UButton square color="neutral" variant="ghost" class="flex-none text-muted" :aria-label="t.chats.menu(name)">
      <Star v-if="favorite" class="size-4 fill-current" aria-hidden="true" />
      <Ellipsis v-else class="size-5" aria-hidden="true" />
    </UButton>
  </UDropdownMenu>
</template>
