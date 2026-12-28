<script setup lang="ts">
/** Das Backlog nach Features (remote-control/325). Was sich mit der Arbeit darin tun lässt, kommt von außen: Es ist dasselbe wie in ihrer eigenen Liste. */
import UButton from '@nuxt/ui/components/Button.vue'
import type { RemoteFeature, RemotePull } from '../../../../../shared/remote/pulls'
import { useRemoteText } from '../../composables/use-remote-text'
import { needingBelow, type BacklogLine } from '../../pulls/feature-tree'
import type { TreeRow } from '../../tree-list'
import TreeList from '../ui/TreeList.vue'
import FeatureRow from './FeatureRow.vue'
import GroupRow from './GroupRow.vue'
import PullRow from './PullRow.vue'

defineProps<{ lines: TreeRow<BacklogLine>[]; selected?: string | undefined }>()
/** `row`: die Zeile, zu der es von `pull` zurückgeht; dieselbe Arbeit steht vielleicht unter mehreren Features. */
defineEmits<{
  fold: [id: string]
  rest: [group: string]
  open: [pull: RemotePull, row: string]
  feature: [feature: RemoteFeature]
}>()
defineSlots<{ menu(line: { pull: RemotePull }): unknown; deeds(line: { feature: RemoteFeature }): unknown }>()
const t = useRemoteText()
function nameOf(line: BacklogLine): string {
  if (line.kind === 'pull') return line.pull.title
  if (line.kind === 'feature') return line.feature.title
  if (line.kind === 'rest') return ''
  return typeof line.of === 'string' ? t.value.pulls.features[line.of] : line.of.epic
}
</script>

<template>
  <TreeList :rows="lines" :name-of="nameOf" @fold="$emit('fold', $event)">
    <template #row="line">
      <GroupRow
        v-if="line.item.kind === 'group'"
        :line="line.item"
        :shut="line.shut"
        :needing="needingBelow(line)"
        :aria-expanded="!line.shut"
        @click="$emit('fold', line.item.id)"
      />
      <FeatureRow
        v-else-if="line.item.kind === 'feature'"
        :line="line.item"
        :aria-current="selected === line.item.id || undefined"
        @click="$emit('feature', line.item.feature)"
      />
      <UButton
        v-else-if="line.item.kind === 'rest'"
        class="h-11 px-3"
        color="primary"
        variant="link"
        @click="line.item.under && $emit('rest', line.item.under)"
        >{{ line.item.shown ? t.pulls.features.less : t.pulls.features.more(line.item.count) }}</UButton
      >
      <PullRow
        v-else
        :pull="line.item.pull"
        :row="line.item.id"
        :spans="line.item.spans"
        :aria-current="selected === line.item.pull.id || undefined"
        @click="$emit('open', line.item.pull, line.item.id)"
      />
    </template>
    <template #menu="{ item }"
      ><slot v-if="item.kind === 'pull'" name="menu" :pull="item.pull" /><slot
        v-else-if="item.kind === 'feature'"
        name="deeds"
        :feature="item.feature"
    /></template>
  </TreeList>
</template>
