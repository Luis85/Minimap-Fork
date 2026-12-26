<script setup lang="ts">
/** Eine Gruppe der Übersicht. Ein Gespräch mit Zweigen ist eine Zeile, daneben seine Mindmap und der Stern für Favoriten. */
import { computed } from 'vue'
import { Network, Star } from '@lucide/vue'
import { sessionStatusWord, statusClass } from '../../../sessions/status'
import { useConnection } from '../../composables/use-connection'
import { usePhone } from '../../composables/use-phone'
import { useRemoteText } from '../../composables/use-remote-text'
import { pullNumber } from '../../pulls/pull-words'
import { isFavorite, leading, starOf, type ChatGroup } from '../../sessions/session-groups'
import type { ChatTree } from '../../sessions/tree'
import SessionRow from './SessionRow.vue'

const props = defineProps<{
  group: ChatGroup
  /** Die einzige Gruppe: Ohne Gemeinsames braucht sie keine Überschrift. */
  alone: boolean
}>()
defineEmits<{ favor: [tree: ChatTree] }>()
const { navigation, opened } = usePhone()
const { selected } = opened
const { device } = useConnection()
const t = useRemoteText()
const status = computed(() => (props.group.by === 'status' ? props.group.status : undefined))
const title = computed(() => {
  const { group } = props
  if (group.by === 'favorite') return t.value.chats.favorites
  if (group.by === 'status') return leading(sessionStatusWord(group.status))
  if (group.by === 'project') return group.project
  if (group.by === 'none') return props.alone ? undefined : t.value.chats.others
  return group.pull ? [pullNumber(group.pull), group.pull.title].filter(Boolean).join(' ') : t.value.chats.noPull
})
/** Was die Überschrift schon nennt, lässt die Zeile weg. */
const without = computed(() => (props.group.by === 'project' || props.group.by === 'pull' ? props.group.by : undefined))
</script>

<template>
  <section :class="status && statusClass(status)">
    <h2 v-if="title" :class="{ 'status-label': status }">
      <span v-if="status" class="status-dot" />
      <span class="words"
        ><span class="truncate" :class="{ 'status-word': status }">{{ title }}</span
        ><span class="count" :class="{ 'status-word': status }">{{ ` · ${group.trees.length}` }}</span></span
      >
    </h2>
    <ul class="rows">
      <li v-for="tree in group.trees" :key="tree.root.id">
        <SessionRow
          :row="tree.front"
          :root="tree.root"
          :stated="!status"
          :without="without"
          :selected="tree.members.some(({ id }) => id === selected)"
          @open="navigation.go({ tab: 'chats', session: tree.front })"
        />
        <button
          v-if="tree.members.length > 1"
          type="button"
          class="button quiet map"
          :aria-label="t.tree.open(tree.members.length - 1)"
          @click="navigation.go({ tab: 'chats', session: tree.front, map: true })"
        >
          <Network :size="18" aria-hidden="true" />{{ tree.members.length - 1 }}
        </button>
        <button
          v-if="device.control"
          type="button"
          class="icon-button star"
          :aria-label="t.chats.favorite(tree.root.title)"
          :aria-pressed="isFavorite(tree)"
          :id="starOf(tree)"
          @click="$emit('favor', tree)"
        >
          <Star :size="18" aria-hidden="true" />
        </button>
      </li>
    </ul>
  </section>
</template>

<style scoped>
h2,
.words {
  display: flex;
  min-width: 0;
}

.count {
  flex: none;
  white-space: pre;
}

li {
  display: flex;
  gap: 4px;
  align-items: center;
}

li > :first-child {
  flex: 1;
  min-width: 0;
}

.map {
  display: inline-flex;
  flex: none;
  gap: 6px;
  align-items: center;
  margin-left: 8px;
  padding: 0 10px;
}

.map:last-child {
  margin-right: -8px;
}

.star {
  flex: none;
  margin-right: -12px;
  color: var(--muted);
  border: 0;
}

/* Nach dem Tippen bleibt am Handy der Zeiger hängen: kein Kasten um den Stern. */
li .star,
li .star:hover:not(:disabled) {
  background: transparent;
}

.star[aria-pressed='true'] {
  color: var(--text);
}

.star[aria-pressed='true'] :deep(svg) {
  fill: currentColor;
}
</style>
