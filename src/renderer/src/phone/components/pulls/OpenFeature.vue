<script setup lang="ts">
/** Das offene Feature mit seinen Wegen (remote-control/326). Nennt die Liste es nicht mehr, geht es dorthin zurück. */
import { computed, watch } from 'vue'
import { useFeatureMoves } from '../../composables/use-feature-moves'
import { useMoveNote } from '../../composables/use-move-note'
import { usePhone } from '../../composables/use-phone'
import { useRemoteText } from '../../composables/use-remote-text'
import { useSureGone } from '../../composables/use-sure-gone'
import { featureRow, workOn } from '../../pulls/feature-tree'
import LoadingState from '../ui/LoadingState.vue'
import FeatureView from './FeatureView.vue'
import MoveNote from './MoveNote.vue'
import ScreenContent from '../frame/ScreenContent.vue'
import ScreenTop from '../frame/ScreenTop.vue'
import ScreenView from '../frame/ScreenView.vue'

const t = useRemoteText()
const { navigation, opened, sessions, backlog } = usePhone()
const { feature } = opened
const { list } = backlog
const note = useMoveNote()
const { said, undo, close } = note
const { move, rises } = useFeatureMoves(note)
const { missing, found } = useSureGone(
  () => navigation.lost({ tab: 'pulls' }, t.value.pulls.features.gone),
  backlog.refresh
)
watch(
  list,
  (now) => {
    if (feature.value) found()
    else if (now?.features) missing()
  },
  { immediate: true }
)
const work = computed(() => feature.value && workOn(feature.value, list.value?.rows ?? [], list.value?.features ?? []))
const epic = computed(() => {
  const at = feature.value
  return at && list.value?.epics?.find(({ id, project }) => id === at.epic && project === at.project)?.title
})
/** In der Folge des Rechners: zuerst, was wartet. */
const chats = computed(() =>
  (feature.value?.chats ?? []).flatMap((id) => sessions.rows.value?.find((row) => row.id === id) ?? [])
)
function back(): void {
  const { feature: at } = navigation.route.value
  navigation.go({ tab: 'pulls' }, at && featureRow(at))
}
</script>

<template>
  <FeatureView
    v-if="feature && work"
    :feature="feature"
    :epic="epic"
    :work="work"
    :chats="chats"
    :rises="rises(feature)"
    @top="move(feature, { how: 'top' })"
    @back="back"
    @chat="navigation.openSession"
    @pull="navigation.go({ tab: 'pulls', feature: { project: feature.project, id: feature.id }, pull: $event })"
  >
    <template #note
      ><MoveNote v-if="said" :text="said.text" :undoable="!!said.back" @undo="undo" @close="close"
    /></template>
  </FeatureView>
  <ScreenView v-else>
    <template #header><ScreenTop :title="t.pulls.features.one" @back="back" /></template>
    <ScreenContent><LoadingState :text="t.waits.details" form="text" /></ScreenContent>
  </ScreenView>
</template>
