<script setup lang="ts">
/** Kein Chat offen: die Übersicht der Sessions, oben die Favoriten, darunter wie gewählt gruppiert und sortiert. */
import UButton from '@nuxt/ui/components/Button.vue'
import { MessageCircle } from '@lucide/vue'
import { computed, nextTick, onUnmounted } from 'vue'
import { useChatMoves } from '../../composables/use-chat-moves'
import { useChatOrder } from '../../composables/use-chat-order'
import { useConnection } from '../../composables/use-connection'
import { usePhone } from '../../composables/use-phone'
import { useProjectFilter } from '../../composables/use-project-filter'
import { useRemoteText } from '../../composables/use-remote-text'
import { groupSpot, projectsOf, sessionGroups } from '../../sessions/session-groups'
import { treesOf, type ChatTree } from '../../sessions/tree'
import NoProject from '../ui/NoProject.vue'
import LoadingState from '../ui/LoadingState.vue'
import ViewEmpty from '../ui/ViewEmpty.vue'
import ChatFilters from './ChatFilters.vue'
import GroupDock from './GroupDock.vue'
import OrderHint from './OrderHint.vue'
import SessionGroup from './SessionGroup.vue'
import ScreenContent from '../frame/ScreenContent.vue'
import ScreenTop from '../frame/ScreenTop.vue'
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
const { groups, ordering, possible, ready, stuck, hold, move, step, said } = useChatMoves(latest, {
  control: () => device.value.control,
  own: () => order.value.sort === 'own'
})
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
function sortOwn(): void {
  order.value = { ...order.value, sort: 'own' }
  stuck.value = undefined
}
onUnmounted(() => own.edit(undefined))
</script>

<template>
  <ScreenView>
    <template #header>
      <ScreenTop :title="chosen || t.allProjects" root>
        <span>{{ t.tabs.chats }}</span>
        <span v-if="elsewhere" class="truncate font-semibold text-warning">{{ t.elsewhere(elsewhere) }}</span>
      </ScreenTop>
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
      <ViewEmpty
        v-else-if="!groups.length"
        :icon="MessageCircle"
        :title="t.chats.empty"
        :text="device.start ? t.chats.first : t.chats.forbidden"
      >
        <UButton v-if="!device.start" color="neutral" variant="outline" @click="navigation.toSettings">{{
          t.toDevice
        }}</UButton>
      </ViewEmpty>
      <SessionGroup
        v-for="group in groups"
        :key="group.key"
        :group="group"
        :alone="groups.length === 1"
        :grouping="order.group === 'own'"
        :ordering="ordering"
        :movable="possible"
        :within="chosen"
        :ready="() => ready(group)"
        @favor="favor"
        @hold="hold"
        @move="(from, to) => move(group, from, to)"
        @step="(from, by) => step(group, from, by)"
      />
      <span class="visually-hidden" role="status">{{ said }}</span>
    </ScreenContent>
    <template #footer>
      <OrderHint v-if="stuck" :why="stuck" @close="stuck = undefined" @sort="sortOwn" />
      <GroupDock v-if="editing" :key="groupSpot(editing)" :editing="editing" @close="closeEditing" />
    </template>
  </ScreenView>
</template>
