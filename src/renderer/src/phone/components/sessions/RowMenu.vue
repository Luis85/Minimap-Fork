<script setup lang="ts">
/** Was sich an der Zeile eines Gesprächs ändern lässt: Favorit, seine Stelle und seine eigene Gruppe. */
import UButton from '@nuxt/ui/components/Button.vue'
import UDropdownMenu from '@nuxt/ui/components/DropdownMenu.vue'
import type { DropdownMenuItem } from '@nuxt/ui/components/DropdownMenu.vue'
import { ChevronDown, ChevronUp, Ellipsis, Plus, Star } from '@lucide/vue'
import { computed, nextTick } from 'vue'
import { usePhone } from '../../composables/use-phone'
import { useRemoteText } from '../../composables/use-remote-text'
import { groupOf, groupSpot, isFavorite } from '../../sessions/session-groups'
import type { ChatTree } from '../../sessions/tree'

const props = defineProps<{
  tree: ChatTree
  /** Die Übersicht zeigt eigene Gruppen. */
  grouping: boolean
  /** Wohin es sich in seiner Gruppe verschieben lässt; leer, wo keine eigene Reihenfolge gilt. */
  ways: readonly (-1 | 1)[]
}>()
const emit = defineEmits<{ favor: []; step: [by: -1 | 1] }>()
const { groups } = usePhone()
const { list } = groups
const t = useRemoteText()
const favorite = computed(() => isFavorite(props.tree))

/** Das Gespräch steht danach woanders; der Fokus geht mit. */
async function put(group: string | undefined): Promise<void> {
  const { tree } = props
  await groups.put(tree, group)
  await nextTick()
  document.getElementById(groupSpot({ tree }))?.focus({ preventScroll: true })
}
const items = computed((): DropdownMenuItem[][] => {
  const { tree, ways, grouping } = props
  const { chats, groups: words } = t.value
  const inside = groupOf(tree, list.value)?.id
  const place = (id: string | undefined, label: string): DropdownMenuItem => ({
    type: 'checkbox',
    label,
    checked: inside === id,
    onSelect: () => void (inside !== id && put(id))
  })
  return [
    [
      { type: 'checkbox', label: chats.favorite, icon: Star, checked: favorite.value, onSelect: () => emit('favor') },
      ...ways.map((by) => ({
        label: by < 0 ? chats.upward : chats.downward,
        icon: by < 0 ? ChevronUp : ChevronDown,
        onSelect: () => emit('step', by)
      }))
    ],
    ...(grouping
      ? [
          [
            ...list.value.map(({ id, name }) => place(id, name)),
            place(undefined, words.rest),
            { label: words.createFor, icon: Plus, onSelect: () => groups.edit({ tree }) }
          ]
        ]
      : [])
  ]
})
</script>

<template>
  <UDropdownMenu :items="items" :content="{ align: 'end' }" :modal="false">
    <UButton
      :id="groupSpot({ tree })"
      class="flex-none"
      color="neutral"
      variant="ghost"
      square
      :aria-label="t.chats.menu(tree.root.title)"
    >
      <Star v-if="favorite" class="size-5 fill-current" aria-hidden="true" />
      <Ellipsis v-else class="size-5" aria-hidden="true" />
    </UButton>
  </UDropdownMenu>
</template>
