<script setup lang="ts">
/** Kein Chat offen: die Übersicht der Sessions, oben die Favoriten, darunter wie gewählt gruppiert und sortiert. */
import UButton from '@nuxt/ui/components/Button.vue'
import { MessageCircle } from '@lucide/vue'
import { ownedSessions } from '../../sessions/owned-sessions'
import AgentSessions from '../agent-chats/AgentSessions.vue'
import OpenInbox from '../inbox/OpenInbox.vue'
import GroupTitle from '../ui/GroupTitle.vue'
import { computed, nextTick, onUnmounted, shallowRef, watchEffect, watch } from 'vue'
import { useChatMoves } from '../../composables/use-chat-moves'
import { useChatOrder } from '../../composables/use-chat-order'
import { useChosenProject } from '../../composables/use-chosen-project'
import { useConnection } from '../../composables/use-connection'
import { usePhone } from '../../composables/use-phone'
import { useRemoteText } from '../../composables/use-remote-text'
import { groupSpot, projectsOf, rowSpot, sessionGroups, type RowPart } from '../../sessions/session-groups'
import { treesOf, type ChatTree } from '../../sessions/tree'
import GrantList from '../grants/GrantList.vue'
import LoadingState from '../ui/LoadingState.vue'
import StaleNotice from '../ui/StaleNotice.vue'
import ViewEmpty from '../ui/ViewEmpty.vue'

import ChatFilters from './ChatFilters.vue'
import GroupDock from './GroupDock.vue'
import OrderHint from './OrderHint.vue'
import RowSheet from './RowSheet.vue'
import SessionGroup from './SessionGroup.vue'
import StartingRow from './StartingRow.vue'
import ScreenContent from '../frame/ScreenContent.vue'
import ScreenTop from '../frame/ScreenTop.vue'
import ScreenView from '../frame/ScreenView.vue'

const { inbox, navigation, sessions, project, starts, groups: own } = usePhone()
const { starting, elsewhere: begun } = starts
const { editing } = own
/** Fehlt, solange die erste Liste noch unterwegs ist. */
const { rows, failed } = sessions
const t = useRemoteText()
const label = computed(() => (inbox.projects.value.length ? t.value.chats.people.sessions : t.value.tabs.chats))
const { device } = useConnection()
const empty = computed(() => {
  const { chats } = t.value
  if (!inbox.projects.value.length)
    return { title: chats.empty, text: device.value.start ? chats.first : chats.forbidden }
  return { title: chats.people.noSessions, text: chats.people.tapAgain }
})
const chosen = useChosenProject(() => projectsOf(rows.value ?? []))
const order = useChatOrder()
const team = computed(() => inbox.projects.value.find((p) => p.name === project.value))
const available = computed(() =>
  (inbox.rows.value ?? []).filter((r) => team.value && r.projectId === team.value.id && !r.archived)
)
const owners = computed(() => {
  if (order.value.group !== 'agent') return []
  return ownedSessions(team.value, available.value, order.value.sort).map(({ address, name, items }) => ({
    key: address ?? 'unknown',
    title: name ?? t.value.chats.unassigned,
    items
  }))
})
const filterable = computed(() => rows.value?.length || available.value.length)
const heading = computed(() => chosen.value || label.value)
const selected = shallowRef<string>()
const conversation = computed(() => available.value.find((row) => row.id === selected.value))
function closeConversation() {
  selected.value = undefined
}
watch(project, closeConversation)
watchEffect((cleanup) => {
  if (!conversation.value) return
  inbox.toDirectory.value = closeConversation
  cleanup(() => {
    inbox.toDirectory.value = undefined
  })
})
const shown = computed(() => (rows.value ?? []).filter((row) => row.project === project.value))
/** Ohne einen Chat gäbe es nichts zu ordnen. */
const latest = computed(() => (shown.value.length ? sessionGroups(shown.value, order.value, own.list.value) : []))
const { groups, ordering, possible, ready, stuck, hold, move, step, said } = useChatMoves(latest, {
  control: () => device.value.control,
  own: () => order.value.sort === 'own'
})
const vacant = computed(
  () => !groups.value.length && !owners.value.length && !starting.value && begun.value === undefined
)
const suggestAgents = computed(() => vacant.value && available.value.length > 0)
/** Was in anderen Projekten auf dich wartet; die Zahl am Reiter zählt es mit. */
const elsewhere = computed(() => {
  const others = (rows.value ?? []).filter((row) => row.project !== project.value)
  return treesOf(others).filter(({ front }) => front.status === 'needs-you').length
})
/** Das Gespräch wechselt die Gruppe; der Fokus geht mit. */
async function favor(tree: ChatTree): Promise<void> {
  const done = sessions.favor(tree)
  await nextTick()
  document.getElementById(groupSpot({ tree }))?.focus({ preventScroll: true })
  await done
}
/** Das Feld geht zu; der Fokus geht dorthin zurück, wo es aufging, oder zu „Neue Gruppe“. */
async function closeEditing(): Promise<void> {
  const from = editing.value
  own.edit(undefined)
  await nextTick()
  const spot = (from && document.getElementById(groupSpot(from))) ?? document.getElementById(groupSpot({}))
  spot?.focus({ preventScroll: true })
}
/** Was gerade über der Übersicht offen ist. */
const looked = shallowRef<{ id: string; part: RowPart }>()
const looks = computed(() => {
  const { id, part } = looked.value ?? {}
  const row = rows.value?.find((one) => one.id === id)
  return row && part && { row, part }
})
/** Der Fokus geht zurück an die Zeile. */
async function closeLook(): Promise<void> {
  const { id } = looked.value ?? {}
  looked.value = undefined
  await nextTick()
  if (id !== undefined) document.getElementById(rowSpot(id))?.focus({ preventScroll: true })
}
function sortOwn(): void {
  order.value = { ...order.value, sort: 'own' }
  stuck.value = undefined
}
onUnmounted(() => own.edit(undefined))
</script>

<template>
  <OpenInbox v-if="conversation" :key="conversation.id" :conversation="conversation" @back="closeConversation" />
  <ScreenView v-else>
    <template #header>
      <ScreenTop :title="heading" root>
        <span v-if="chosen">{{ label }}</span>
        <span v-if="elsewhere" class="truncate font-semibold text-warning">{{ t.elsewhere(elsewhere) }}</span>
      </ScreenTop>
      <ChatFilters
        v-if="filterable"
        v-model:order="order"
        v-model:ordering="ordering"
        :movable="possible"
        :grouping="device.control"
        @create="own.edit({})"
      />
    </template>
    <ScreenContent>
      <GrantList />
      <StaleNotice v-if="order.group === 'agent'" :stale="inbox.failed.value" @retry="inbox.refresh" />
      <LoadingState v-if="!rows" :text="t.waits.chats" form="rows" :failed="failed" @retry="sessions.refresh" />
      <ViewEmpty v-else-if="suggestAgents" :icon="MessageCircle" :title="t.chats.people.sessions">
        <UButton color="neutral" variant="outline" @click="order = { ...order, group: 'agent' }"
          >{{ t.chats.groups.agent }} · {{ available.length }}</UButton
        >
      </ViewEmpty>
      <ViewEmpty v-else-if="vacant" :icon="MessageCircle" :title="empty.title" :text="empty.text">
        <UButton v-if="!device.start" color="neutral" variant="outline" @click="navigation.toSettings">{{
          t.toDevice
        }}</UButton>
      </ViewEmpty>
      <StartingRow v-if="begun !== undefined" :text="begun" />
      <section v-for="owner in owners" :key="owner.key" class="-mx-2">
        <GroupTitle class="wrap-anywhere">{{ owner.title }} · {{ owner.items.length }}</GroupTitle>
        <AgentSessions :rows="owner.items" :seen="inbox.seen" :archive="false" @open="selected = $event.id" />
      </section>
      <SessionGroup
        v-for="group in groups"
        :key="group.key"
        :group="group"
        :alone="groups.length === 1"
        :grouping="order.group === 'own'"
        :ordering="ordering"
        :movable="possible"
        :within="project"
        :ready="() => ready(group)"
        @favor="favor"
        @hold="hold"
        @move="(from, to) => move(group, from, to)"
        @step="(from, by) => step(group, from, by)"
        @show="(row, part) => (looked = { id: row.id, part })"
      />
      <span class="visually-hidden" role="status">{{ said }}</span>
      <RowSheet v-if="looks" :key="looks.row.id" v-bind="looks" @close="closeLook" />
    </ScreenContent>
    <template #footer>
      <OrderHint v-if="stuck" :why="stuck" @close="stuck = undefined" @sort="sortOwn" />
      <GroupDock v-if="editing" :key="groupSpot(editing)" :editing="editing" @close="closeEditing" />
    </template>
  </ScreenView>
</template>
