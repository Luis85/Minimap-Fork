<script setup lang="ts">
/** Eine Gruppe der Übersicht. Unter einem Chat stehen seine Zweige; neben ihm die Mindmap und der Stern für das ganze Gespräch. */
import { computed, ref } from 'vue'
import { ChevronDown, Network, Pencil, Star } from '@lucide/vue'
import { useConnection } from '../../composables/use-connection'
import { usePhone } from '../../composables/use-phone'
import { useRemoteText } from '../../composables/use-remote-text'
import { pullNumber } from '../../pulls/pull-words'
import { groupSpot, isFavorite, starOf, type ChatGroup } from '../../sessions/session-groups'
import type { RemoteRow } from '../../../../../shared/remote'
import { branchRows, SHOWN_BRANCHES, type ChatTree } from '../../sessions/tree'
import GroupChoice from './GroupChoice.vue'
import OrderRows from './OrderRows.vue'
import SessionRow from './SessionRow.vue'

const props = defineProps<{
  group: ChatGroup
  /** Die einzige Gruppe: Ohne Gemeinsames braucht sie keine Überschrift. */
  alone: boolean
  /** Die Übersicht zeigt eigene Gruppen: An jeder Zeile lässt sich ihre ändern. */
  grouping: boolean
  /** Die Gespräche lassen sich gerade umstellen; mehr zeigt die Gruppe dann nicht. */
  ordering: boolean
  /** Das Projekt, das schon über der Liste steht; leer: keines. */
  within: string
}>()
defineEmits<{
  favor: [tree: ChatTree]
  hold: [on: boolean]
  move: [from: number, to: number]
  step: [from: number, by: -1 | 1]
}>()
const { navigation, opened, groups } = usePhone()
const { selected } = opened
const { device } = useConnection()
const t = useRemoteText()
const title = computed(() => {
  const { group } = props
  if (group.by === 'favorite') return t.value.chats.favorites
  if (group.by === 'project') return group.project
  if (group.by === 'own') return group.group?.name ?? t.value.groups.rest
  if (group.by === 'none') return props.alone ? undefined : t.value.chats.others
  return group.pull ? [pullNumber(group.pull), group.pull.title].filter(Boolean).join(' ') : t.value.chats.noPull
})
/** Die eigene Gruppe, wenn sie sich hier ändern lässt. */
const own = computed(() => (device.value.control && props.group.by === 'own' ? props.group.group : undefined))
/** Was die Überschrift schon nennt, lässt die Zeile weg. */
function without({ project, pull }: RemoteRow, branch = false): ('project' | 'pull')[] {
  const { group } = props
  return [
    ...(branch || project === props.within || (group.by === 'project' && group.project === project)
      ? (['project'] as const)
      : []),
    ...(group.by === 'pull' && group.pull?.id === pull?.id ? (['pull'] as const) : [])
  ]
}
/** Diese Gespräche zeigen alle Zweige. */
const unfolded = ref<ReadonlySet<string>>(new Set())
const branches = (tree: ChatTree) => branchRows(tree, unfolded.value.has(tree.root.id) ? undefined : SHOWN_BRANCHES)
const folds = ({ members }: ChatTree): boolean => members.length - 1 > SHOWN_BRANCHES
function fold({ root }: ChatTree): void {
  const now = new Set(unfolded.value)
  if (!now.delete(root.id)) now.add(root.id)
  unfolded.value = now
}
</script>

<template>
  <section>
    <div v-if="title" class="head">
      <h2 :class="{ full: group.by === 'own' }">
        <span class="words"
          ><span class="truncate">{{ title }}</span><span class="count">{{ ` · ${group.trees.length}` }}</span></span
        >
      </h2>
      <button
        v-if="own && !ordering"
        :id="groupSpot({ group: own })"
        type="button"
        class="icon-button edit"
        :aria-label="t.groups.edit(own.name)"
        @click="groups.edit({ group: own })"
      >
        <Pencil :size="16" aria-hidden="true" />
      </button>
    </div>
    <OrderRows
      v-if="ordering"
      :trees="group.trees"
      @hold="$emit('hold', $event)"
      @move="(from, to) => $emit('move', from, to)"
      @step="(from, by) => $emit('step', from, by)"
    />
    <ul v-else-if="group.trees.length" class="rows">
      <li v-for="tree in group.trees" :key="tree.root.id">
        <SessionRow
          :row="tree.root"
          stated
          :without="without(tree.root)"
          :selected="tree.root.id === selected"
          @open="navigation.go({ tab: 'chats', session: tree.root })"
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
        <GroupChoice v-if="device.control && grouping" :tree="tree" />
        <ul v-if="tree.members.length > 1" class="branches" :aria-label="t.tree.under(tree.root.title)">
          <li v-for="{ row, origin, depth } in branches(tree)" :key="row.id" :class="{ deep: depth > 1 }">
            <SessionRow
              :row="row"
              :origin="origin.title"
              stated
              :without="without(row, true)"
              :selected="row.id === selected"
              @open="navigation.go({ tab: 'chats', session: row })"
            />
          </li>
          <li v-if="folds(tree)">
            <button
              type="button"
              class="button quiet fold"
              :aria-expanded="unfolded.has(tree.root.id)"
              @click="fold(tree)"
            >
              <ChevronDown :size="16" aria-hidden="true" />{{
                unfolded.has(tree.root.id) ? t.tree.fewer : t.tree.more(tree.members.length - 1 - SHOWN_BRANCHES)
              }}
            </button>
          </li>
        </ul>
      </li>
    </ul>
  </section>
</template>

<style scoped>
.head {
  display: flex;
  gap: 8px;
  align-items: end;
}

.head > h2 {
  flex: 1;
}

/* Einen selbst gewählten Namen schneidet nichts ab. */
.full .words {
  display: block;
  overflow-wrap: anywhere;
}

.full .truncate {
  white-space: normal;
}

.edit {
  flex: none;
  margin: 0 -12px -5px 0;
  color: var(--muted);
  border: 0;
}

/* Nach dem Tippen bleibt am Handy der Zeiger hängen: kein Kasten um den Stift. */
.head .edit,
.head .edit:hover:not(:disabled) {
  background: transparent;
}

h2,
.words {
  display: flex;
  min-width: 0;
}

.count {
  flex: none;
  white-space: pre;
}

.rows > li {
  display: flex;
  flex-wrap: wrap;
  column-gap: 4px;
  align-items: center;
}

.rows > li > :first-child {
  flex: 1;
  min-width: 0;
}

/* Eine Linie hält die Zweige am Ursprung zusammen. Tiefere rücken nur einmal weiter ein, damit der Titel Platz behält. */
.branches {
  flex: 1 0 100%;
  min-width: 0;
  margin: 0 0 8px;
  padding: 0 0 0 12px;
  border-left: 1px solid var(--line-strong);
  box-sizing: border-box;
  list-style: none;
}

.deep {
  padding-left: 16px;
}

.fold {
  display: inline-flex;
  gap: 6px;
  align-items: center;
  margin-left: -8px;
  padding: 0 8px;
}

.fold[aria-expanded='true'] svg {
  transform: rotate(180deg);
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
