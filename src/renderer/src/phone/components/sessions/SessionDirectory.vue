<script setup lang="ts">
/** Kein Chat offen: die Übersicht der Sessions, oben die Favoriten, darunter wie gewählt gruppiert und sortiert. */
import { agentSections, ownedSessions } from '../../sessions/owned-sessions'
import AgentSessions from '../agent-chats/AgentSessions.vue'
import type { RemoteInboxRow } from '../../../../../shared/remote/inbox'
import type { ChatProject } from '../../inbox/agent-chats'
import GroupTitle from '../ui/GroupTitle.vue'
import { computed, nextTick, onUnmounted, shallowRef } from 'vue'
import { useChatMoves } from '../../composables/use-chat-moves'
import { useChatOrder } from '../../composables/use-chat-order'
import { useChosenProject } from '../../composables/use-chosen-project'
import { useConnection } from '../../composables/use-connection'
import { usePhone } from '../../composables/use-phone'
import { useRemoteText } from '../../composables/use-remote-text'
import { groupSpot, projectsOf, rowSpot, sessionGroups, type RowPart } from '../../sessions/session-groups'
import { treeOf, treesOf, type ChatTree } from '../../sessions/tree'
import GrantList from '../grants/GrantList.vue'

import AgentPicker from './AgentPicker.vue'
import SessionListState from './SessionListState.vue'
import ChatFilters from './ChatFilters.vue'
import GroupDock from './GroupDock.vue'
import OrderHint from './OrderHint.vue'
import RowSheet from './RowSheet.vue'
import SessionGroup from './SessionGroup.vue'
import StartingRow from './StartingRow.vue'
import ScreenContent from '../frame/ScreenContent.vue'
import ScreenTop from '../frame/ScreenTop.vue'
import ScreenView from '../frame/ScreenView.vue'

const props = defineProps<{ team: ChatProject | undefined; available: RemoteInboxRow[] }>()
defineEmits<{ open: [id: string] }>()
const { inbox, sessions, project, starts, groups: own, owners: attachments } = usePhone()
const { released } = attachments
const { starting, elsewhere: begun } = starts
const { editing } = own
/** Fehlt, solange die erste Liste noch unterwegs ist. */
const { rows } = sessions
const t = useRemoteText()
const label = computed(() => (inbox.projects.value.length ? t.value.chats.people.sessions : t.value.tabs.chats))
const { device } = useConnection()
const chosen = useChosenProject(() => projectsOf(rows.value ?? []))
const order = useChatOrder()
const owners = computed(() => {
  if (order.value.group !== 'agent') return []
  return ownedSessions(props.team, props.available, order.value.sort)
})
const filterable = computed(() => rows.value?.length || props.available.length)
const heading = computed(() => chosen.value || label.value)
const shown = computed(() => (rows.value ?? []).filter((row) => row.project === project.value))
/** Ohne einen Chat gäbe es nichts zu ordnen. */
const latest = computed(() =>
  shown.value.length ? sessionGroups(shown.value, order.value, own.list.value, inbox.projects.value) : []
)
const { groups, ordering, possible, ready, stuck, hold, move, step, said } = useChatMoves(latest, {
  control: () => device.value.control,
  own: () => order.value.sort === 'own'
})
/** Nach Agent trägt jeder Abschnitt eine Überschrift über beidem, sonst sagt sie die Gruppe selbst. */
const sections = computed(() => {
  if (order.value.group === 'agent') return agentSections(props.team, owners.value, groups.value)
  return groups.value.map((group) => ({ key: group.key, name: undefined, items: [], group }))
})
const vacant = computed(() => !sections.value.length && !starting.value && begun.value === undefined)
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
  const tree = part === 'agent' ? treeOf(rows.value ?? [], id ?? '') : undefined
  return row && part && { row, part, tree }
})
/** Der Fokus geht zurück an die Zeile. */
async function closeLook(): Promise<void> {
  const { id } = looked.value ?? {}
  looked.value = undefined
  await nextTick()
  if (id !== undefined) document.getElementById(rowSpot(id))?.focus({ preventScroll: true })
}
/** Für Vorleser; zu sehen ist es an der Zeile. */
const told = shallowRef('')
async function attached(title: string, agent: string): Promise<void> {
  told.value = t.value.owners.attached(title, agent)
  await closeLook()
}
function sortOwn(): void {
  order.value = { ...order.value, sort: 'own' }
  stuck.value = undefined
}
onUnmounted(() => own.edit(undefined))
</script>

<template>
  <ScreenView>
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
      <SessionListState
        :group="order.group"
        :vacant="vacant"
        :available="available.length"
        @show-agents="order = { ...order, group: 'agent' }"
      />
      <StartingRow v-if="begun !== undefined" :text="begun" />
      <template v-for="{ key, name, items, group } in sections" :key="key">
        <section v-if="order.group === 'agent'" class="-mx-2">
          <GroupTitle class="wrap-anywhere"
            >{{ name ?? t.chats.unassigned }} · {{ items.length + (group?.trees.length ?? 0) }}</GroupTitle
          >
          <AgentSessions
            v-if="items.length"
            :rows="items"
            :seen="inbox.seen"
            :archive="false"
            @open="$emit('open', $event.id)"
          />
        </section>
        <SessionGroup
          v-if="group"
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
      </template>
      <span class="visually-hidden" role="status">{{ said }}</span>
      <span class="visually-hidden" role="status">{{
        released === undefined ? told : t.owners.released(released)
      }}</span>
      <AgentPicker v-if="looks?.tree" :tree="looks.tree" @close="closeLook" @done="attached(looks.row.title, $event)" />
      <RowSheet
        v-else-if="looks && looks.part !== 'agent'"
        :key="looks.row.id"
        :row="looks.row"
        :part="looks.part"
        @close="closeLook"
      />
    </ScreenContent>
    <template #footer>
      <OrderHint v-if="stuck" :why="stuck" @close="stuck = undefined" @sort="sortOwn" />
      <GroupDock v-if="editing" :key="groupSpot(editing)" :editing="editing" @close="closeEditing" />
    </template>
  </ScreenView>
</template>
