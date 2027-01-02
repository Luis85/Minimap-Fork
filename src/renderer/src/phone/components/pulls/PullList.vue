<script setup lang="ts">
/** Das Backlog: die Pull Requests des gewählten Projekts als Baum, gefiltert als flache Liste (remote-control/317). */
import { computed, shallowRef, watch } from 'vue'
import { pullNeedsYou, type RemotePull } from '../../../../../shared/remote/pulls'
import { useChosenProject } from '../../composables/use-chosen-project'
import { useConnection } from '../../composables/use-connection'
import { useFeatureView } from '../../composables/use-feature-view'
import { useHandover } from '../../composables/use-handover'
import { useMoveNote } from '../../composables/use-move-note'
import { usePhone } from '../../composables/use-phone'
import { usePullMoves } from '../../composables/use-pull-moves'
import { useRemoteText } from '../../composables/use-remote-text'
import { chatOf, pullDeeds, sessionsOf } from '../../pulls/pull-deeds'
import { foldsOf, isDone, isFlat, isStack, pullLines, pullsIn, withFolds } from '../../pulls/pull-list'
import { pullWays } from '../../pulls/pull-order'
import { pullsBelow, stacked, stackGroups } from '../../pulls/pull-stack'
import { pullNumber } from '../../pulls/pull-words'
import { foldedAll, foldState, toggled, type TreeFolds } from '../../tree-list'
import FeatureTree from './FeatureTree.vue'
import MoveNote from './MoveNote.vue'
import NestSheet from './NestSheet.vue'
import PastPulls from './PastPulls.vue'
import PullFilters from './PullFilters.vue'
import PullMenu from './PullMenu.vue'
import PullsNone from './PullsNone.vue'
import PullsTop from './PullsTop.vue'
import PullTree from './PullTree.vue'
import SyncLine from './SyncLine.vue'
import ScreenContent from '../frame/ScreenContent.vue'
import ScreenView from '../frame/ScreenView.vue'

const { navigation, backlog, project, sessions } = usePhone()
/** Ohne `list` ist die erste noch unterwegs, mit `failed` ließ sie sich nicht lesen. */
const { list, failed, arrived } = backlog
const filter = computed({ get: () => backlog.filter.value, set: backlog.choose })
const t = useRemoteText()
const { online, device } = useConnection()
const chosen = useChosenProject(() => (list.value?.projects ?? []).map(({ name }) => name))
/** Zur Roadmap kommt man auch, wenn die Arbeitsliste gerade nicht verfügbar ist. */
const canChoose = computed(() => !!chosen.value || !!list.value?.projects.length)
const all = computed(() => pullsIn(list.value?.rows ?? [], project.value))
const stack = computed(() => isStack(filter.value))
/** Die Zeilen im Baum, der gerade gilt. */
const inTree = computed(() => (stack.value ? stacked(all.value) : all.value))
const lines = computed(() => pullLines(inTree.value, filter.value))
/** „Nach Aufbau“ steht je Ziel für sich, sonst ist es eine Liste ohne Überschrift. */
const groups = computed(() => {
  if (done.value || byFeature.value) return []
  const { noBase } = t.value.pulls
  if (stack.value)
    return stackGroups(lines.value).map((group) => ({ ...group, key: group.base ?? '', heading: group.base ?? noBase }))
  return lines.value.length ? [{ key: '', lines: lines.value, heading: undefined }] : []
})
const below = computed(() => (stack.value ? pullsBelow(all.value) : undefined))
/** „auf #372“; hat der darunter keine Nummer, sein Branch. */
const ontoOf = ({ id, base }: RemotePull): string | undefined => {
  const under = below.value?.get(id)
  return below.value && ((under && pullNumber(under)) ?? base)
}
const done = computed(() => isDone(filter.value))
const byFeature = computed(() => filter.value.view === 'features')
const features = useFeatureView(
  all,
  () => list.value,
  () => project.value,
  filter
)
/** So viele Zeilen der Ansicht dich brauchen. */
const needing = computed(() => (byFeature.value ? features.needing.value : all.value.filter(pullNeedsYou).length))
const flat = computed(() => isFlat(filter.value))
/** In einer flachen Liste: unter wem er sonst steht. */
const aboveOf = ({ under }: RemotePull) => (flat.value && under ? all.value.find(({ id }) => id === under) : undefined)
const note = useMoveNote()
const { said, tell, undo, close } = note
const { move } = usePullMoves(all, filter, note)
/** Was dort beim langen Drücken stand, gilt in den anderen Sortierungen nicht. */
watch(stack, (on) => on || close())
/** Die Ordnung liegt am Rechner und gilt je Projekt. Fehlt die Verbindung, ist sie nur gesperrt: Verschwände sie, spränge die Liste (379). */
const arrangeable = computed(() => device.value.control && !!project.value)
/** Ob sich die Zeilen ziehen lassen. */
const movable = computed(() => arrangeable.value && online.value && !flat.value && !stack.value)
/** Was sich an jedem ohne Ziehen ändern lässt; gerechnet mit dem ganzen Baum, denn es geht auch in einer gefilterten Liste. */
const ways = computed(() => (arrangeable.value && !stack.value ? pullWays(all.value, filter.value.sort) : undefined))
const waysOf = ({ id }: RemotePull) => ways.value?.get(id)
/** Für den gerade jemand wählt, unter wen er soll. */
const nesting = shallowRef<{ pull: RemotePull; choices: RemotePull[] }>()
function askNest(pull: RemotePull): void {
  nesting.value = { pull, choices: waysOf(pull)?.choices() ?? [] }
}
function nest(at: string): void {
  const own = nesting.value?.pull.id
  nesting.value = undefined
  if (own !== undefined) void move(own, { how: 'into', at })
}
const deedsOf = (pull: RemotePull) => pullDeeds(pull, sessions.rows.value, device.value.start)
/** Öffnet den Chat dazu; ohne einen beginnt er am geöffneten Pull Request. */
function toChat(pull: RemotePull): void {
  const chat = chatOf(sessionsOf(sessions.rows.value, pull.id))
  if (chat) navigation.openSession(chat)
  else navigation.go({ tab: 'pulls', pull })
}
const { problem, hand } = useHandover(backlog.refresh)
async function handOver(pull: RemotePull, step: 'give' | 'take-back'): Promise<void> {
  await hand(pull.id, step)
  if (problem.value) tell(t.value.autopilot.problem[problem.value])
}
/** Ohne Baum gibt es nichts zuzuklappen; der Knopf behält seinen Platz. */
const folded = computed(() => {
  if (flat.value) return 'none'
  return byFeature.value ? features.folded.value : foldState(inTree.value, foldsOf(filter.value))
})
const fold = (folds: TreeFolds): void => void (filter.value = withFolds(filter.value, folds))
const foldAll = (): void =>
  byFeature.value ? features.foldAll() : fold(foldedAll(inTree.value, foldsOf(filter.value)))
/** Wartet hier nichts mehr, geht der Schalter aus: Sonst verschwände die Liste beim nächsten Mal von selbst. */
watch(
  () =>
    !!filter.value.waiting && all.value.length > 0 && !needing.value && (!byFeature.value || !!features.lines.value),
  (done) => {
    if (done) filter.value = { ...filter.value, waiting: undefined }
  },
  { immediate: true }
)
/** Warum die Liste leer ist: Der Filter lässt nichts übrig (`filtered`), oder es gibt keine (`none`), auch kein Projekt (`closed`). */
const empty = computed(() => {
  if (!list.value?.projects.length) return 'closed'
  if (done.value || byFeature.value || lines.value.length) return undefined
  if (all.value.length) return 'filtered'
  return known.value ? 'none' : undefined
})
/** Dasselbe, solange der Rechner noch keine Liste schickte. */
const missing = computed(() => (failed.value ? 'unread' : 'loading'))
const showAll = (): void => void (filter.value = { ...filter.value, stage: undefined, waiting: undefined })
const states = computed(() => list.value?.projects.filter(({ name }) => name === project.value) ?? [])
/** Ohne jeden Abgleich ist offen, ob es welche gibt: Dann steht nur da, was im Weg ist. */
const known = computed(() =>
  states.value.every(
    ({ syncedMs, fetchedMs, problem }) => (syncedMs ?? fetchedMs) !== undefined || problem === 'unsupported'
  )
)
/** Was in anderen Projekten auf dich wartet; die Zahl am Reiter zählt es mit. */
const elsewhere = computed(
  () => (list.value?.rows ?? []).filter((pull) => pull.project !== project.value && pullNeedsYou(pull)).length
)
</script>

<template>
  <ScreenView>
    <template #header>
      <PullsTop :chosen="chosen" :elsewhere="elsewhere" :folded="folded" @fold="foldAll" />
      <PullFilters v-if="canChoose" v-model:filter="filter" :rows="all" :waiting="needing" />
    </template>
    <ScreenContent :steady="list" :fresh="arrived">
      <template v-if="list">
        <SyncLine :projects="states" />
        <PullsNone v-if="empty" :why="empty" @clear="showAll" />
        <PastPulls v-else-if="done" />
        <FeatureTree v-else-if="byFeature" :features="features" :arrangeable="arrangeable && online" :note="note">
          <template #menu="{ pull }">
            <PullMenu :pull="pull" :deeds="deedsOf(pull)" @chat="toChat(pull)" @hand="handOver(pull, $event)" />
          </template>
        </FeatureTree>
        <PullTree
          v-for="group in groups"
          :key="group.key"
          :lines="group.lines"
          :heading="group.heading"
          :stack="stack"
          :movable="movable"
          :above-of="aboveOf"
          :onto-of="ontoOf"
          @fold="fold(toggled(foldsOf(filter), $event))"
          @move="move"
          @locked="tell(t.pulls.order.fixed)"
        >
          <template #menu="{ item }">
            <PullMenu
              :pull="item"
              :ways="waysOf(item)"
              :deeds="deedsOf(item)"
              @chat="toChat(item)"
              @hand="handOver(item, $event)"
              @move="move(item.id, $event)"
              @nest="askNest(item)"
            />
          </template>
        </PullTree>
        <NestSheet
          v-if="nesting"
          :pull="nesting.pull"
          :choices="nesting.choices"
          @close="nesting = undefined"
          @choose="nest"
        />
      </template>
      <PullsNone v-else :why="missing" @retry="backlog.refresh" />
    </ScreenContent>
    <template #footer
      ><MoveNote v-if="said" :text="said.text" :undoable="!!said.back" @undo="undo" @close="close"
    /></template>
  </ScreenView>
</template>
