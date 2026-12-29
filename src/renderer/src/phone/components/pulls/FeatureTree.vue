<script setup lang="ts">
/** Das Backlog in der Ansicht „Features“ (remote-control/325), samt Rangfolge (327) und dem, was statt der Liste dasteht. */
import UButton from '@nuxt/ui/components/Button.vue'
import { Layers } from '@lucide/vue'
import { computed } from 'vue'
import type { RemoteEpic, RemoteFeature, RemotePull } from '../../../../../shared/remote/pulls'
import { useFeatureMoves } from '../../composables/use-feature-moves'
import type { useFeatureView } from '../../composables/use-feature-view'
import type { MoveNote } from '../../composables/use-move-note'
import { usePhone } from '../../composables/use-phone'
import { useRemoteText } from '../../composables/use-remote-text'
import LoadingState from '../ui/LoadingState.vue'
import ViewEmpty from '../ui/ViewEmpty.vue'
import FeatureList from './FeatureList.vue'
import FeatureMenu from './FeatureMenu.vue'

const props = defineProps<{
  features: ReturnType<typeof useFeatureView>
  /** Dieses Gerät darf das gewählte Projekt gerade ordnen. */
  arrangeable: boolean
  note: MoveNote
}>()
defineSlots<{ menu(line: { pull: RemotePull }): unknown }>()
const { navigation, opened, backlog } = usePhone()
const { filter, failed } = backlog
const { selected } = opened
const t = useRemoteText()
/** Ohne ist die Liste noch unterwegs, oder der Rechner nannte keine Features. */
const { lines } = props.features
const ranking = useFeatureMoves(props.note)
/** Ob sich die Zeilen ziehen lassen; `fixed`: Sie stehen gerade nicht in ihrer Rangfolge. */
const moves = computed(() => {
  if (!props.arrangeable || filter.value.waiting) return undefined
  return filter.value.sort === 'own' ? 'free' : 'fixed'
})
/** Aus einer anderen Sortierung ist danach die Rangfolge zu sehen; „Rückgängig“ führt auch dorthin zurück. */
function toTop(one: RemoteFeature | RemoteEpic): void {
  const { sort } = filter.value
  backlog.choose({ ...filter.value, sort: 'own' })
  void ranking.move(one, { how: 'top' }, () => backlog.choose({ ...filter.value, sort }))
}
</script>

<template>
  <FeatureList
    v-if="lines?.length"
    :lines="lines"
    :selected="selected"
    :movable="moves === 'free'"
    :fixed="moves === 'fixed'"
    @move="(one, how, at) => ranking.move(one, { how, at })"
    @locked="note.tell(t.pulls.features.fixed)"
    @fold="features.fold"
    @rest="features.rest"
    @feature="({ project: name, id }) => navigation.go({ tab: 'pulls', feature: { project: name, id } })"
    @open="(pull, row) => navigation.go({ tab: 'pulls', pull, spot: row })"
  >
    <template #menu="line"><slot name="menu" v-bind="line" /></template>
    <template #deeds="{ one }"><FeatureMenu :one="one" :rises="ranking.rises(one)" @top="toTop(one)" /></template>
  </FeatureList>
  <ViewEmpty v-else-if="lines" :icon="Layers" :title="t.pulls.features.empty" />
  <ViewEmpty v-else-if="failed" role="alert" :icon="Layers" :title="t.pulls.features.unread">
    <UButton color="neutral" variant="outline" @click="backlog.refresh">{{ t.retry }}</UButton>
  </ViewEmpty>
  <LoadingState v-else :text="t.waits.features" form="rows" />
</template>
