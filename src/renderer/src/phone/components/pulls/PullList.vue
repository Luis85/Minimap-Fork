<script setup lang="ts">
/** Das Backlog: die Pull Requests des gewählten Projekts als Baum, gefiltert als flache Liste (remote-control/317). Wie alt der Abgleich ist, steht im Kopf. */
import UButton from '@nuxt/ui/components/Button.vue'
import { ChevronsDownUp, ChevronsUpDown, GitPullRequest, Lightbulb, RefreshCw } from '@lucide/vue'
import { computed, shallowRef, useTemplateRef, watch } from 'vue'
import { pullNeedsYou, type RemotePull } from '../../../../../shared/remote/pulls'
import { usePrMessages } from '../../../composables/use-pr-messages'
import { useChosenProject } from '../../composables/use-chosen-project'
import { useConnection } from '../../composables/use-connection'
import { usePhone } from '../../composables/use-phone'
import { usePullMoves } from '../../composables/use-pull-moves'
import { useRemoteText } from '../../composables/use-remote-text'
import { createRow, useRowFocus } from '../../composables/use-view-focus'
import { isFlat, pullLines, pullsIn } from '../../pulls/pull-list'
import { pullWays } from '../../pulls/pull-order'
import { foldedAll, foldState, toggled } from '../../tree-list'
import LoadingState from '../ui/LoadingState.vue'
import NoProject from '../ui/NoProject.vue'
import TreeList from '../ui/TreeList.vue'
import ViewEmpty from '../ui/ViewEmpty.vue'
import MoveNote from './MoveNote.vue'
import NestSheet from './NestSheet.vue'
import PullFilters from './PullFilters.vue'
import PullMenu from './PullMenu.vue'
import PullRow from './PullRow.vue'
import PullSyncAge from './PullSyncAge.vue'
import SyncProblems from './SyncProblems.vue'
import ScreenContent from '../frame/ScreenContent.vue'
import ScreenTop from '../frame/ScreenTop.vue'
import ScreenView from '../frame/ScreenView.vue'

const { navigation, opened, backlog, project } = usePhone()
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
const lines = computed(() => pullLines(all.value, filter.value))
const flat = computed(() => isFlat(filter.value))
/** In einer flachen Liste: unter wem er sonst steht. */
const aboveOf = ({ under }: RemotePull) => (flat.value && under ? all.value.find(({ id }) => id === under) : undefined)
const { move, undo, said, close } = usePullMoves(all, filter)
/** Die Ordnung liegt am Rechner und gilt je Projekt. */
const arrangeable = computed(() => device.value.control && online.value && !!project.value)
/** Was sich an jedem ohne Ziehen ändern lässt; gerechnet mit dem ganzen Baum, denn es geht auch in einer gefilterten Liste. */
const ways = computed(() => (arrangeable.value ? pullWays(all.value, filter.value.sort) : undefined))
/** Für den gerade jemand wählt, unter wen er soll. */
const nesting = shallowRef<{ pull: RemotePull; choices: RemotePull[] }>()
function nest(at: string): void {
  const own = nesting.value?.pull.id
  nesting.value = undefined
  if (own !== undefined) void move(own, { how: 'into', at })
}
/** Ohne Baum gibt es nichts zuzuklappen; der Knopf behält seinen Platz. */
const folded = computed(() => (flat.value ? 'none' : foldState(all.value, filter.value.folds)))
const fold = (folds: typeof filter.value.folds): void => void (filter.value = { ...filter.value, folds })
/** Wartet hier nichts mehr, geht der Schalter aus: Sonst verschwände die Liste beim nächsten Mal von selbst. */
watch(
  () => !!filter.value.waiting && all.value.length > 0 && !all.value.some(pullNeedsYou),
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
            @click="fold(foldedAll(all, filter.folds))"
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
      <PullFilters v-if="list && (list.rows.length || flat)" v-model:filter="filter" :rows="all" />
    </template>
    <ScreenContent :steady="list">
      <template v-if="list">
        <SyncProblems :projects="states" />
        <NoProject v-if="!list.projects.length" />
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
        <TreeList
          :rows="lines"
          :name-of="({ title }) => title"
          :movable="arrangeable && !flat"
          @fold="fold(toggled(filter.folds, $event))"
          @move="move"
        >
          <template #row="{ item, below, shut, lifted }">
            <PullRow
              :pull="item"
              :named="item.project !== project"
              :hidden="shut ? below : []"
              :carried="lifted ? below.length : 0"
              :above="aboveOf(item)"
              :aria-current="selected === item.id || undefined"
              @click="navigation.go({ tab: 'pulls', pull: item })"
            />
          </template>
          <template #menu="{ item }">
            <PullMenu
              v-if="ways"
              :pull="item"
              :ways="ways.get(item.id)"
              @move="move(item.id, $event)"
              @nest="nesting = { pull: item, choices: ways?.get(item.id)?.choices() ?? [] }"
            />
          </template>
        </TreeList>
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
