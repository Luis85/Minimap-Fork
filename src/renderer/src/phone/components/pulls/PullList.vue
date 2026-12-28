<script setup lang="ts">
/** Das Backlog: die Pull Requests des gewählten Projekts als Baum, gefiltert als flache Liste (remote-control/317). Wie alt der Abgleich ist, steht im Kopf. */
import UButton from '@nuxt/ui/components/Button.vue'
import { ChevronsDownUp, ChevronsUpDown, GitPullRequest, Layers, Lightbulb, RefreshCw } from '@lucide/vue'
import { computed, shallowRef, useTemplateRef, watch } from 'vue'
import { pullNeedsYou, type RemoteEpic, type RemoteFeature, type RemotePull } from '../../../../../shared/remote/pulls'
import { usePrMessages } from '../../../composables/use-pr-messages'
import { useChosenProject } from '../../composables/use-chosen-project'
import { useConnection } from '../../composables/use-connection'
import { useFeatureMoves } from '../../composables/use-feature-moves'
import { useFeatureView } from '../../composables/use-feature-view'
import { useHandover } from '../../composables/use-handover'
import { useMoveNote } from '../../composables/use-move-note'
import { usePhone } from '../../composables/use-phone'
import { usePullMoves } from '../../composables/use-pull-moves'
import { useRemoteText } from '../../composables/use-remote-text'
import { createRow, useRowFocus } from '../../composables/use-view-focus'
import { chatOf, pullDeeds, sessionsOf } from '../../pulls/pull-deeds'
import { foldsOf, isDone, isFlat, isStack, pullLines, pullsIn, withFolds } from '../../pulls/pull-list'
import { pullWays } from '../../pulls/pull-order'
import { pullsBelow, stacked, stackGroups } from '../../pulls/pull-stack'
import { pullNumber } from '../../pulls/pull-words'
import { foldedAll, foldState, toggled, type TreeFolds } from '../../tree-list'
import GroupTitle from '../ui/GroupTitle.vue'
import LoadingState from '../ui/LoadingState.vue'
import NoProject from '../ui/NoProject.vue'
import TreeList from '../ui/TreeList.vue'
import ViewEmpty from '../ui/ViewEmpty.vue'
import FeatureList from './FeatureList.vue'
import FeatureMenu from './FeatureMenu.vue'
import MoveNote from './MoveNote.vue'
import NestSheet from './NestSheet.vue'
import PastPulls from './PastPulls.vue'
import PullFilters from './PullFilters.vue'
import PullMenu from './PullMenu.vue'
import PullRow from './PullRow.vue'
import PullSyncAge from './PullSyncAge.vue'
import SyncProblems from './SyncProblems.vue'
import ScreenContent from '../frame/ScreenContent.vue'
import ScreenTop from '../frame/ScreenTop.vue'
import ScreenView from '../frame/ScreenView.vue'

const { navigation, opened, backlog, project, sessions } = usePhone()
/**
 * Ohne `list` ist die erste noch unterwegs, mit `failed` ließ sie sich nicht lesen. `syncing`: Der Abgleich, den jemand
 * hier verlangte, läuft.
 */
const { list, failed, syncing } = backlog
const { selected } = opened
const filter = computed({ get: () => backlog.filter.value, set: backlog.choose })
const t = useRemoteText()
const messages = usePrMessages()
const { online, device } = useConnection()
const create = useTemplateRef<{ $el: HTMLElement }>('create')
useRowFocus(
  computed(() => create.value?.$el ?? null),
  () => createRow
)
const chosen = useChosenProject(() => (list.value?.projects ?? []).map(({ name }) => name))
const all = computed(() => pullsIn(list.value?.rows ?? [], project.value))
const stack = computed(() => isStack(filter.value))
/** Die Zeilen im Baum, der gerade gilt. */
const inTree = computed(() => (stack.value ? stacked(all.value) : all.value))
const lines = computed(() => pullLines(inTree.value, filter.value))
/** „Nach Aufbau“ steht je Ziel für sich, sonst ist es eine Liste ohne Überschrift. */
const groups = computed(() =>
  stack.value ? stackGroups(lines.value) : lines.value.length ? [{ base: '', lines: lines.value }] : []
)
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
const ranking = useFeatureMoves(note)
/** Aus einer anderen Sortierung ist danach die Rangfolge zu sehen; „Rückgängig“ führt auch dorthin zurück. */
function toTop(one: RemoteFeature | RemoteEpic): void {
  const { sort } = filter.value
  filter.value = { ...filter.value, sort: 'own' }
  void ranking.move(one, { how: 'top' }, () => (filter.value = { ...filter.value, sort }))
}
/** Was dort beim langen Drücken stand, gilt in den anderen Sortierungen nicht. */
watch(stack, (on) => on || close())
/** Die Ordnung liegt am Rechner und gilt je Projekt. */
const arrangeable = computed(() => device.value.control && online.value && !!project.value)
/** Was sich an jedem ohne Ziehen ändern lässt; gerechnet mit dem ganzen Baum, denn es geht auch in einer gefilterten Liste. */
const ways = computed(() => (arrangeable.value && !stack.value ? pullWays(all.value, filter.value.sort) : undefined))
/** Für den gerade jemand wählt, unter wen er soll. */
const nesting = shallowRef<{ pull: RemotePull; choices: RemotePull[] }>()
function nest(at: string): void {
  const own = nesting.value?.pull.id
  nesting.value = undefined
  if (own !== undefined) void move(own, { how: 'into', at })
}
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
      <ScreenTop :title="chosen || t.tabs.pulls" root>
        <!-- Was woanders wartet, bleibt ganz lesbar: Auf schmalem Schirm weicht ihm erst das Alter, dann der Name des Reiters. -->
        <span v-if="chosen" :class="{ 'max-[379px]:hidden': elsewhere }">{{ t.tabs.pulls }}</span>
        <span v-if="elsewhere" class="min-w-0 shrink truncate font-semibold text-warning">{{
          t.elsewhere(elsewhere)
        }}</span>
        <PullSyncAge :class="{ 'max-[439px]:hidden': elsewhere }" :projects="states" />
        <template #end>
          <UButton
            :icon="folded === 'shut' ? ChevronsUpDown : ChevronsDownUp"
            color="neutral"
            variant="ghost"
            square
            :aria-label="folded === 'shut' ? t.pulls.unfold : t.pulls.foldAll"
            :disabled="folded === 'none'"
            @click="foldAll"
          />
          <UButton
            :icon="RefreshCw"
            color="neutral"
            variant="ghost"
            square
            :ui="{ leadingIcon: syncing ? 'motion-safe:animate-spin' : '' }"
            :aria-label="messages.pullRequests.sync(undefined)"
            :aria-busy="syncing"
            :disabled="syncing || !online"
            @click="backlog.sync"
          />
          <UButton
            ref="create"
            :icon="Lightbulb"
            color="neutral"
            variant="ghost"
            square
            :aria-label="t.newIdea"
            :disabled="!online"
            @click="navigation.go({ tab: 'pulls', form: true, idea: true })"
          />
        </template>
      </ScreenTop>
      <PullFilters v-if="list?.projects.length" v-model:filter="filter" :rows="all" :waiting="needing" />
    </template>
    <ScreenContent :steady="list">
      <template v-if="list">
        <SyncProblems :projects="states" />
        <NoProject v-if="!list.projects.length" />
        <PastPulls v-else-if="done" />
        <template v-else-if="byFeature">
          <FeatureList
            v-if="features.lines.value?.length"
            :lines="features.lines.value"
            :selected="selected"
            :movable="arrangeable && !filter.waiting && filter.sort === 'own'"
            :fixed="arrangeable && !filter.waiting && filter.sort !== 'own'"
            @move="(one, how, at) => ranking.move(one, { how, at })"
            @locked="tell(t.pulls.features.fixed)"
            @fold="features.fold"
            @rest="features.rest"
            @feature="({ project: name, id }) => navigation.go({ tab: 'pulls', feature: { project: name, id } })"
            @open="(pull, row) => navigation.go({ tab: 'pulls', pull, spot: row })"
          >
            <template #menu="{ pull }">
              <PullMenu
                :pull="pull"
                :deeds="pullDeeds(pull, sessions.rows.value, device.start && online)"
                @chat="toChat(pull)"
                @hand="handOver(pull, $event)"
              />
            </template>
            <template #deeds="{ one }"
              ><FeatureMenu :one="one" :rises="ranking.rises(one)" @top="toTop(one)"
            /></template>
          </FeatureList>
          <ViewEmpty v-else-if="features.lines.value" :icon="Layers" :title="t.pulls.features.empty" />
          <ViewEmpty v-else-if="failed" role="alert" :icon="Layers" :title="t.pulls.features.unread">
            <UButton color="neutral" variant="outline" @click="backlog.refresh">{{ t.retry }}</UButton>
          </ViewEmpty>
          <LoadingState v-else />
        </template>
        <ViewEmpty
          v-else-if="!lines.length && all.length"
          :icon="GitPullRequest"
          :title="messages.pullRequests.noResults"
        >
          <UButton
            color="neutral"
            variant="outline"
            @click="filter = { ...filter, stage: undefined, waiting: undefined }"
            >{{ t.pulls.filter.clear }}</UButton
          >
        </ViewEmpty>
        <ViewEmpty v-else-if="!lines.length && known" :icon="GitPullRequest" :title="t.pulls.empty" />
        <template v-for="group in done || byFeature ? [] : groups" :key="group.base ?? ''">
          <GroupTitle v-if="stack">{{ group.base ?? t.pulls.noBase }}</GroupTitle>
          <TreeList
            :rows="group.lines"
            :name-of="({ title }) => title"
            :movable="arrangeable && !flat && !stack"
            :fixed="stack"
            :dense="stack"
            @fold="fold(toggled(foldsOf(filter), $event))"
            @move="move"
            @locked="tell(t.pulls.order.fixed)"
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
            <template #menu="{ item }">
              <PullMenu
                :pull="item"
                :ways="ways?.get(item.id)"
                :deeds="pullDeeds(item, sessions.rows.value, device.start && online)"
                @chat="toChat(item)"
                @hand="handOver(item, $event)"
                @move="move(item.id, $event)"
                @nest="nesting = { pull: item, choices: ways?.get(item.id)?.choices() ?? [] }"
              />
            </template>
          </TreeList>
        </template>
        <NestSheet
          v-if="nesting"
          :pull="nesting.pull"
          :choices="nesting.choices"
          @close="nesting = undefined"
          @choose="nest"
        />
      </template>
      <ViewEmpty v-else-if="failed" role="alert" :icon="GitPullRequest" :title="t.pulls.unread">
        <UButton color="neutral" variant="outline" @click="backlog.refresh">{{ t.retry }}</UButton>
      </ViewEmpty>
      <LoadingState v-else />
    </ScreenContent>
    <template #footer
      ><MoveNote v-if="said" :text="said.text" :undoable="!!said.back" @undo="undo" @close="close"
    /></template>
  </ScreenView>
</template>
