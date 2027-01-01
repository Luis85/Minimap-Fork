<script setup lang="ts">
/** Eine Gruppe der Übersicht. Unter einem Chat stehen seine Zweige; neben ihm die Mindmap und das Menü für das ganze Gespräch. */
import UButton from '@nuxt/ui/components/Button.vue'
import { Network, Pencil } from '@lucide/vue'
import { computed, ref, useTemplateRef } from 'vue'
import { useConnection } from '../../composables/use-connection'
import { usePhone } from '../../composables/use-phone'
import { useRemoteText } from '../../composables/use-remote-text'
import { useRowDrag } from '../../composables/use-row-drag'
import { contactLabel } from '../../inbox/agent-chats'
import { pullNumber } from '../../pulls/pull-words'
import { groupSpot, type ChatGroup, type RowPart } from '../../sessions/session-groups'
import type { RemoteRow } from '../../../../../shared/remote'
import { branchRows, SHOWN_BRANCHES, type ChatTree } from '../../sessions/tree'
import GroupTitle from '../ui/GroupTitle.vue'
import BranchList from './BranchList.vue'
import OrderRows from './OrderRows.vue'
import RowMenu from './RowMenu.vue'
import SessionRow from './SessionRow.vue'

const props = defineProps<{
  group: ChatGroup
  /** Die einzige Gruppe: Ohne Gemeinsames braucht sie keine Überschrift. */
  alone: boolean
  /** Die Übersicht zeigt eigene Gruppen: An jeder Zeile lässt sich ihre ändern. */
  grouping: boolean
  /** Die Gespräche lassen sich gerade umstellen; mehr zeigt die Gruppe dann nicht. */
  ordering: boolean
  /** Die eigene Reihenfolge gilt und lässt sich ändern. */
  movable: boolean
  /** Das Projekt, das schon über der Liste steht; leer: keines. */
  within: string
  /** Nach langem Druck: ob sich ein Gespräch greifen lässt. */
  ready: () => boolean
}>()
const emit = defineEmits<{
  favor: [tree: ChatTree]
  hold: [on: boolean]
  move: [from: number, to: number]
  step: [from: number, by: -1 | 1]
  show: [row: RemoteRow, part: RowPart]
}>()
const { navigation, opened, groups, owners } = usePhone()
const { selected } = opened
const { device } = useConnection()
const t = useRemoteText()
const title = computed(() => {
  const { group } = props
  // Der Abschnitt darüber nennt ihn und zählt mit.
  if (group.by === 'agent') return undefined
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
function agentFor(tree: ChatTree): string | undefined {
  const agent = props.group.by === 'agent' ? undefined : owners.agentOf(tree)
  return agent && contactLabel(agent, owners.projectOf(tree.root)?.contacts ?? [])
}
/** Diese Gespräche zeigen alle Zweige. */
const unfolded = ref<ReadonlySet<string>>(new Set())
/** Wohin sich das Gespräch an dieser Stelle verschieben lässt. */
const waysAt = (at: number): (-1 | 1)[] => {
  const { movable, group } = props
  return ([-1, 1] as const).filter((by) => movable && group.trees[at + by])
}
const { drag, press, shiftOf, swallow, quiet } = useRowDrag(useTemplateRef('list'), {
  held: (on) => emit('hold', on),
  drop: (from, { gap }) => emit('move', from, gap),
  ready: () => props.ready()
})
const gripAt = (at: number): '' | undefined => (drag.value?.from === at ? '' : undefined)
/** Die gezogene Zeile hebt sich ab, die anderen rücken weich zur Seite. */
function lookAt(at: number): string {
  if (!drag.value) return ''
  return drag.value.from === at
    ? 'relative z-1 bg-accented ring-2 ring-primary'
    : 'motion-safe:transition-transform motion-safe:duration-150'
}
const branches = (tree: ChatTree) => branchRows(tree, unfolded.value.has(tree.root.id) ? undefined : SHOWN_BRANCHES)
/** Ob unter dem Chat Ungelesenes steckt, das hier gerade nicht steht. */
function hides(tree: ChatTree): boolean {
  const shown = new Set(branches(tree).map(({ row }) => row.id))
  return tree.members.some(({ id, unread }) => unread && id !== tree.root.id && !shown.has(id))
}
function fold({ root }: ChatTree): void {
  const now = new Set(unfolded.value)
  if (!now.delete(root.id)) now.add(root.id)
  unfolded.value = now
}
</script>

<template>
  <section class="-mx-2">
    <div v-if="title" class="flex items-end gap-2">
      <GroupTitle class="min-w-0 flex-1 wrap-anywhere">{{ title }} · {{ group.trees.length }}</GroupTitle>
      <UButton
        v-if="own && !ordering"
        :id="groupSpot({ group: own })"
        class="-mb-2.5 flex-none"
        :icon="Pencil"
        color="neutral"
        variant="ghost"
        square
        :aria-label="t.groups.edit(own.name)"
        @click="groups.edit({ group: own })"
      />
    </div>
    <OrderRows
      v-if="ordering"
      :trees="group.trees"
      @hold="$emit('hold', $event)"
      @move="(from, to) => $emit('move', from, to)"
      @step="(from, by) => $emit('step', from, by)"
    />
    <ul
      v-else-if="group.trees.length"
      ref="list"
      class="m-0 list-none p-0 select-none [-webkit-touch-callout:none]"
      @click.capture="swallow"
      @contextmenu="quiet"
    >
      <li
        v-for="(tree, at) in group.trees"
        :key="tree.root.id"
        class="rounded-lg"
        :class="lookAt(at)"
        :style="{ transform: shiftOf(at) }"
        :data-grip="gripAt(at)"
        @pointerdown="press($event, at)"
      >
        <div class="flex items-center">
          <SessionRow
            class="flex-1"
            :row="tree.root"
            :without="without(tree.root)"
            :selected="tree.root.id === selected"
            :hides="hides(tree)"
            :agent="agentFor(tree)"
            @open="navigation.go({ tab: 'chats', session: tree.root })"
          />
          <UButton
            v-if="tree.members.length > 1"
            class="flex-none px-2.5"
            :icon="Network"
            color="neutral"
            variant="ghost"
            :aria-label="t.tree.open(tree.members.length - 1)"
            @click="navigation.go({ tab: 'chats', session: tree.front, map: true })"
            >{{ tree.members.length - 1 }}</UButton
          >
          <RowMenu
            :row="tree.root"
            :tree="tree"
            :grouping="grouping"
            :ways="waysAt(at)"
            @favor="$emit('favor', tree)"
            @step="$emit('step', at, $event)"
            @show="$emit('show', tree.root, $event)"
          />
        </div>
        <BranchList
          v-if="tree.members.length > 1"
          :tree="tree"
          :rows="branches(tree)"
          :unfolded="unfolded.has(tree.root.id)"
          :without="(row) => without(row, true)"
          @open="(row) => navigation.go({ tab: 'chats', session: row })"
          @show="(row, part) => $emit('show', row, part)"
          @fold="fold(tree)"
        />
      </li>
    </ul>
  </section>
</template>
