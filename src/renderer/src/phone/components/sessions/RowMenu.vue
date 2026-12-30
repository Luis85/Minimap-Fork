<script setup lang="ts">
/**
 * Das Menü an der Zeile einer Session: sie umbenennen und ihre Umgebung ansehen (remote-control/285). Am obersten Chat
 * dazu, was fürs ganze Gespräch gilt: Favorit, seine Stelle und seine eigene Gruppe.
 */
import UButton from '@nuxt/ui/components/Button.vue'
import UDropdownMenu from '@nuxt/ui/components/DropdownMenu.vue'
import type { DropdownMenuItem } from '@nuxt/ui/components/DropdownMenu.vue'
import { ChevronDown, ChevronUp, Ellipsis, Info, Pencil, Plus, Star } from '@lucide/vue'
import { computed, nextTick } from 'vue'
import type { RemoteRow } from '../../../../../shared/remote'
import { useConnection } from '../../composables/use-connection'
import { usePhone } from '../../composables/use-phone'
import { useRemoteText } from '../../composables/use-remote-text'
import { groupOf, groupSpot, isFavorite, rowSpot, type RowPart } from '../../sessions/session-groups'
import type { ChatTree } from '../../sessions/tree'

const props = defineProps<{
  row: RemoteRow
  /** Das Gespräch, wenn sie sein oberster Chat ist. */
  tree?: ChatTree
  /** Die Übersicht zeigt eigene Gruppen. */
  grouping?: boolean
  /** Wohin es sich in seiner Gruppe verschieben lässt; leer, wo keine eigene Reihenfolge gilt. */
  ways?: readonly (-1 | 1)[]
}>()
const emit = defineEmits<{ favor: []; step: [by: -1 | 1]; show: [part: RowPart] }>()
const { groups } = usePhone()
const { list } = groups
const t = useRemoteText()
const { device } = useConnection()
const favorite = computed(() => !!props.tree && isFavorite(props.tree))

/** Das Gespräch steht danach woanders; der Fokus geht mit. */
async function put(tree: ChatTree, group: string | undefined): Promise<void> {
  await groups.put(tree, group)
  await nextTick()
  document.getElementById(groupSpot({ tree }))?.focus({ preventScroll: true })
}
/** Umbenennen geht wie im Chat: nur bei einem nativen eines offenen Projekts, und nur mit dem Recht dazu (204). */
const own = computed((): DropdownMenuItem[] => {
  const { kind, closed } = props.row
  const { rename, about } = t.value
  return [
    ...(device.value.control && kind === 'native' && !closed
      ? [{ label: rename, icon: Pencil, onSelect: () => emit('show', 'name') }]
      : []),
    { label: about.tabs.setup, icon: Info, onSelect: () => emit('show', 'setup') }
  ]
})
const items = computed((): DropdownMenuItem[][] => {
  const { tree, ways = [], grouping } = props
  if (!tree || !device.value.control) return [own.value]
  const { chats, groups: words } = t.value
  const inside = groupOf(tree, list.value)?.id
  const place = (id: string | undefined, label: string): DropdownMenuItem => ({
    type: 'checkbox',
    label,
    checked: inside === id,
    onSelect: () => void (inside !== id && put(tree, id))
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
    own.value,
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
      :id="rowSpot(row.id)"
      class="flex-none"
      color="neutral"
      variant="ghost"
      square
      :aria-label="t.chats.menu(row.title)"
    >
      <Star v-if="favorite" class="size-5 fill-current" aria-hidden="true" />
      <Ellipsis v-else class="size-5" aria-hidden="true" />
    </UButton>
  </UDropdownMenu>
</template>
