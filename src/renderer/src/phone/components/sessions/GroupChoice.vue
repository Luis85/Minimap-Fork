<script setup lang="ts">
/** An der Zeile eines Gesprächs: in welcher eigenen Gruppe es liegt. Öffnet die Liste des Handys. */
import { computed, nextTick } from 'vue'
import { Folder } from '@lucide/vue'
import { usePhone } from '../../composables/use-phone'
import { useRemoteText } from '../../composables/use-remote-text'
import { groupOf, groupSpot } from '../../sessions/session-groups'
import type { ChatTree } from '../../sessions/tree'

const props = defineProps<{ tree: ChatTree }>()
const { groups } = usePhone()
const { list } = groups
const t = useRemoteText()
/** Keine Kennung einer Gruppe: Die Wahl führt zum Namen einer neuen. */
const CREATE = 'create'
const chosen = computed(() => groupOf(props.tree, list.value)?.id ?? '')
async function pick({ target }: Event): Promise<void> {
  if (!(target instanceof HTMLSelectElement)) return
  const { value } = target
  const { tree } = props
  target.value = chosen.value
  if (value === CREATE) return groups.edit({ tree })
  await groups.put(tree, value || undefined)
  // Das Gespräch steht jetzt woanders; der Fokus geht mit.
  await nextTick()
  document.getElementById(groupSpot({ tree }))?.focus({ preventScroll: true })
}
</script>

<template>
  <span class="choice">
    <Folder :size="18" aria-hidden="true" />
    <select :id="groupSpot({ tree })" :aria-label="t.groups.of(tree.root.title)" :value="chosen" @change="pick">
      <option value="">{{ t.groups.rest }}</option>
      <option v-for="group in list" :key="group.id" :value="group.id">{{ group.name }}</option>
      <option :value="CREATE">{{ t.groups.createFor }}</option>
    </select>
  </span>
</template>

<style scoped>
.choice {
  position: relative;
  display: grid;
  flex: none;
  place-items: center;
  width: 44px;
  height: 44px;
  margin-right: -12px;
  color: var(--muted);
}

.choice:has(select:focus-visible) {
  border-radius: var(--radius-m);
  outline: 2px solid var(--accent);
  outline-offset: -2px;
}

select {
  position: absolute;
  inset: 0;
  width: 100%;
  opacity: 0;
  cursor: pointer;
}
</style>
