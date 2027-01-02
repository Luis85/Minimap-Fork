<script setup lang="ts">
/** Die Agenten eines Projekts. Anlegen darf nur ein Gerät mit beiden Rechten. */
import UButton from '@nuxt/ui/components/Button.vue'
import { Bot, Plus } from '@lucide/vue'
import { computed } from 'vue'
import type { RemoteAgentProject } from '../../../../../shared/remote/agents'
import { agentKey } from '../../composables/use-agents'
import { useConnection } from '../../composables/use-connection'
import { usePhone } from '../../composables/use-phone'
import { useRemoteText } from '../../composables/use-remote-text'
import GroupTitle from '../ui/GroupTitle.vue'
import ViewEmpty from '../ui/ViewEmpty.vue'
import AgentRow from './AgentRow.vue'

defineProps<{ project: RemoteAgentProject }>()
const t = useRemoteText()
const { online, device } = useConnection()
const { navigation } = usePhone()
const allowed = computed(() => device.value.control && device.value.start)
</script>

<template>
  <section class="-mx-2">
    <div class="flex items-end justify-between gap-2">
      <GroupTitle class="min-w-0 wrap-anywhere">{{ project.name }}</GroupTitle>
      <UButton
        v-if="allowed && project.team"
        class="-mb-2"
        square
        :icon="Plus"
        color="neutral"
        variant="ghost"
        :aria-label="`${t.agents.create}: ${project.name}`"
        :disabled="!online"
        @click="navigation.openAgent({ project: project.id })"
      />
    </div>
    <p v-if="!project.team" class="m-0 px-3 text-sm text-warning" role="status">{{ t.agents.unread }}</p>
    <ViewEmpty
      v-else-if="!project.team.agents.length && !project.team.broken.length"
      :icon="Bot"
      :title="t.agents.empty"
    />
    <ul v-else class="m-0 list-none p-0">
      <li v-for="agent in project.team.agents" :key="agent.id">
        <AgentRow
          :agent="agent"
          :row="agentKey({ project: project.id, id: agent.id })"
          @click="navigation.openAgent({ project: project.id, id: agent.id })"
        />
      </li>
      <li
        v-for="file in project.team.broken"
        :key="file"
        class="flex flex-wrap justify-between gap-x-4 gap-y-1 px-3 py-3 text-sm wrap-anywhere"
      >
        <span>{{ file }}</span><span class="text-error">{{ t.agents.broken }}</span>
      </li>
    </ul>
  </section>
</template>
