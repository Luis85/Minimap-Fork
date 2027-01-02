<script setup lang="ts">
/** Eine Gruppe des Backlogs als Baum; „Nach Aufbau“ steht über ihr, wohin sie führt. */
import type { RemotePull } from '../../../../../shared/remote/pulls'
import { usePhone } from '../../composables/use-phone'
import type { TreeRow, TreeSpot } from '../../tree-list'
import GroupTitle from '../ui/GroupTitle.vue'
import TreeList from '../ui/TreeList.vue'
import PullRow from './PullRow.vue'

defineProps<{
  lines: TreeRow<RemotePull>[]
  heading: string | undefined
  /** „Nach Aufbau“: Die Ordnung steht fest. */
  stack: boolean
  movable: boolean
  /** In einer flachen Liste: unter wem er sonst steht. */
  aboveOf: (pull: RemotePull) => RemotePull | undefined
  /** Worauf er aufbaut. */
  ontoOf: (pull: RemotePull) => string | undefined
}>()
defineEmits<{ fold: [id: string]; move: [id: string, spot: TreeSpot]; locked: [] }>()
defineSlots<{ menu(line: { item: RemotePull }): unknown }>()
const { navigation, opened, project } = usePhone()
const { selected } = opened
</script>

<template>
  <GroupTitle v-if="heading !== undefined">{{ heading }}</GroupTitle>
  <TreeList
    :rows="lines"
    :name-of="({ title }) => title"
    :movable="movable"
    :fixed="stack"
    :dense="stack"
    @fold="$emit('fold', $event)"
    @move="(id, spot) => $emit('move', id, spot)"
    @locked="$emit('locked')"
  >
    <template #row="{ item, below, shut, lifted }">
      <PullRow
        :pull="item"
        :named="item.project !== project"
        :hidden="shut ? below : []"
        :carried="lifted ? below.length : 0"
        :above="aboveOf(item)"
        :onto="ontoOf(item)"
        :aria-current="selected === item.id || undefined"
        @click="navigation.go({ tab: 'pulls', pull: item })"
      />
    </template>
    <template #menu="{ item }"><slot name="menu" :item="item" /></template>
  </TreeList>
</template>
