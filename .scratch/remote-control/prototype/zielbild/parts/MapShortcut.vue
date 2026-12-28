<script setup lang="ts">
/** Dieselbe Karte aus Chat, PR und Ticket. Ein Pull Request zählt als Station, nicht als Chat (274). */
import { computed, ref } from 'vue'
import { canReadChat, go, here, inProject, openTree, pathTo, s, visiblePull } from '../store'
import BottomSheet from './BottomSheet.vue'
import RowButton from './RowButton.vue'

const choose = ref(false)
const groups = computed(() => {
  const { view, id } = here.value
  const pulls = new Set(
    s.pulls
      .filter(
        (p) => inProject(p) && visiblePull(p) && (view === 'B2' ? p.id === id : view === 'B6' && id && p.tickets.includes(id))
      )
      .map((p) => p.id)
  )
  const roots = new Map<string, { title: string; count: number; at?: string }>()
  for (const chat of s.chats) {
    if (!inProject(chat) || !canReadChat(chat)) continue
    const root = pathTo(chat.id)[0]
    if (!root) continue
    const branch = roots.get(root.id) ?? { title: root.title, count: 0 }
    branch.count++
    if (chat.id === id || (chat.pull && pulls.has(chat.pull))) branch.at ??= chat.id
    roots.set(root.id, branch)
  }
  return [...roots.values()].flatMap(({ at, title, count }) => (at && count >= 2 ? [{ at, title, count }] : []))
})
function show(id: string) {
  choose.value = false
  openTree(id)
  s.mapPick = undefined
  s.mapFocus = id
  s.mapView = undefined
  go('C2')
}
</script>

<template>
  <UButton
    v-if="groups.length"
    square
    color="neutral"
    variant="ghost"
    icon="i-lucide-network"
    :aria-label="
      groups.length === 1 ? 'Karte öffnen · ' + groups[0]!.count + ' Chats' : 'Karte wählen · ' + groups.length + ' Gespräche'
    "
    :aria-haspopup="groups.length > 1 ? 'dialog' : undefined"
    @click="groups.length === 1 ? show(groups[0]!.at) : (choose = true)"
  />
  <BottomSheet v-if="groups.length > 1" title="Karte wählen" v-model:open="choose">
    <RowButton v-for="group in groups" :key="group.at" :title="group.title" @click="show(group.at)"
      >{{ group.count }} Chats</RowButton
    >
  </BottomSheet>
</template>
