<script setup lang="ts">
/** Kein Chat offen: die Übersicht der Sessions, oben die Favoriten, darunter wie gewählt gruppiert und sortiert. */
import { computed, nextTick } from 'vue'
import { useChatOrder } from '../../composables/use-chat-order'
import { useConnection } from '../../composables/use-connection'
import { usePhone } from '../../composables/use-phone'
import { useProjectFilter } from '../../composables/use-project-filter'
import { useRemoteText } from '../../composables/use-remote-text'
import { projectsOf, sessionGroups, starOf } from '../../sessions/session-groups'
import { treesOf, type ChatTree } from '../../sessions/tree'
import NoProject from '../ui/NoProject.vue'
import LoadingState from '../ui/LoadingState.vue'
import ChatFilters from './ChatFilters.vue'
import SessionGroup from './SessionGroup.vue'
import ScreenContent from '../frame/ScreenContent.vue'
import ScreenHeader from '../frame/ScreenHeader.vue'
import ScreenView from '../frame/ScreenView.vue'

const { navigation, sessions, projects: available } = usePhone()
/** Fehlt, solange die erste Liste noch unterwegs ist. */
const { rows, failed } = sessions
const t = useRemoteText()
const { device } = useConnection()
const { project, names: projects } = useProjectFilter(() => projectsOf(rows.value ?? []))
/** Am Rechner ist nichts offen, worin ein Chat beginnen könnte. */
const nowhere = computed(() => available.known.value !== undefined && !available.open.value.length)
const order = useChatOrder()
const groups = computed(() =>
  sessionGroups(
    (rows.value ?? []).filter((row) => !project.value || row.project === project.value),
    order.value
  )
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
</script>

<template>
  <ScreenView>
    <template #header>
      <ScreenHeader :title="t.tabs.chats" root>
        <span v-if="elsewhere" class="status-needs-you status-word">{{ t.elsewhere(elsewhere) }}</span>
      </ScreenHeader>
      <ChatFilters v-if="rows?.length" v-model:project="project" v-model:order="order" :projects="projects" />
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
        @favor="favor"
      />
    </ScreenContent>
  </ScreenView>
</template>
