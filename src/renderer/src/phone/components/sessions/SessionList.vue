<script setup lang="ts">
/** Kein Chat offen: die Übersicht der Sessions, oben die Favoriten, darunter wie gewählt gruppiert und sortiert. */
import { computed, nextTick, onUnmounted } from 'vue'
import { useChatMoves } from '../../composables/use-chat-moves'
import { useChatOrder } from '../../composables/use-chat-order'
import { useConnection } from '../../composables/use-connection'
import { usePhone } from '../../composables/use-phone'
import { useProjectFilter } from '../../composables/use-project-filter'
import { useRemoteText } from '../../composables/use-remote-text'
import { groupSpot, projectsOf, sessionGroups, starOf } from '../../sessions/session-groups'
import { treesOf, type ChatTree } from '../../sessions/tree'
import NoProject from '../ui/NoProject.vue'
import LoadingState from '../ui/LoadingState.vue'
import ChatFilters from './ChatFilters.vue'
import GroupDock from './GroupDock.vue'
import SessionGroup from './SessionGroup.vue'
import ScreenContent from '../frame/ScreenContent.vue'
import ScreenHeader from '../frame/ScreenHeader.vue'
import ScreenView from '../frame/ScreenView.vue'

const { navigation, sessions, projects: available, groups: own } = usePhone()
const { editing } = own
/** Fehlt, solange die erste Liste noch unterwegs ist. */
const { rows, failed } = sessions
const t = useRemoteText()
const { device } = useConnection()
const { chosen, project, names: projects } = useProjectFilter(() => projectsOf(rows.value ?? []))
/** Am Rechner ist nichts offen, worin ein Chat beginnen könnte. */
const nowhere = computed(() => available.known.value !== undefined && !available.open.value.length)
const order = useChatOrder()
const shown = computed(() => (rows.value ?? []).filter((row) => !project.value || row.project === project.value))
/** Ohne einen Chat gäbe es nichts zu ordnen. */
const latest = computed(() => (shown.value.length ? sessionGroups(shown.value, order.value, own.list.value) : []))
const { groups, ordering, possible, hold, move, step, said } = useChatMoves(
  latest,
  () => device.value.control && order.value.sort === 'own'
)
/** Der Filter blendet aus, was in anderen Projekten wartet; die Zahl am Reiter zählt es mit. */
const elsewhere = computed(() => {
  if (!project.value) return 0
  const others = (rows.value ?? []).filter((row) => row.project !== project.value)
  return treesOf(others).filter(({ front }) => front.status === 'needs-you').length
})
/** Das Gespräch wechselt die Gruppe; der Fokus geht mit. */
async function favor(tree: ChatTree): Promise<void> {
  const done = sessions.favor(tree)
  await nextTick()
  document.getElementById(starOf(tree))?.focus({ preventScroll: true })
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
onUnmounted(() => own.edit(undefined))
</script>

<template>
  <ScreenView>
    <template #header>
      <ScreenHeader :title="t.tabs.chats" root>
        <span v-if="chosen" class="truncate">{{ chosen }}</span>
        <span v-if="elsewhere" class="status-needs-you status-word">{{ t.elsewhere(elsewhere) }}</span>
      </ScreenHeader>
      <ChatFilters
        v-if="rows?.length"
        v-model:project="project"
        v-model:order="order"
        v-model:ordering="ordering"
        :movable="possible"
        :projects="projects"
        :grouping="device.control"
        @create="own.edit({})"
      />
    </template>
    <ScreenContent>
      <LoadingState v-if="!rows" :failed="failed" @retry="sessions.refresh" />
      <NoProject v-else-if="!groups.length && device.start && nowhere" />
      <p v-else-if="!groups.length && device.start" class="empty">{{ t.idea.welcome }}</p>
      <div v-else-if="!groups.length" class="empty">
        <p>{{ t.noRight }}</p>
        <button type="button" class="button" @click="navigation.toSettings">{{ t.toDevice }}</button>
      </div>
      <SessionGroup
        v-for="group in groups"
        :key="group.key"
        :group="group"
        :alone="groups.length === 1"
        :grouping="order.group === 'own'"
        :ordering="ordering"
        :within="chosen"
        @favor="favor"
        @hold="hold"
        @move="(from, to) => move(group, from, to)"
        @step="(from, by) => step(group, from, by)"
      />
      <span class="visually-hidden" role="status">{{ said }}</span>
    </ScreenContent>
    <template #footer>
      <GroupDock v-if="editing" :key="groupSpot(editing)" :editing="editing" @close="closeEditing" />
    </template>
  </ScreenView>
</template>
