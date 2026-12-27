<script setup lang="ts">
import { computed, onMounted, ref, useTemplateRef, watch } from 'vue'
import { useInboxSearchKey } from '../../composables/use-inbox-search-key'
import { useInboxProfileMessages } from '../../composables/use-inbox-profile-messages'
import { useInboxStore } from '../../stores/inbox'
import { useInboxDelivery } from '../../stores/inbox-delivery'
import { useInboxAgents } from '../../stores/inbox-agents'
import { useInboxAccess } from '../../stores/inbox-access'
import { isOpenWork } from '../../agent-inbox/agent-work'
import { agentStatusText, projectState, profileForm } from '../../agent-inbox/agent-why'
import { displayState, providerName } from '../../agent-inbox/profiles'
import { isOpenDelivery } from '../../agent-inbox/delivery-state'
import type { InboxGrant } from '../../../../shared/agent-inbox/access'
import { SHIPPED_AGENT_ID } from '../../../../shared/agent-profiles/shipped-agent'
import type { AgentProfile } from '../../../../shared/agent-profiles/model'
import InboxTeamDialog from './InboxTeamDialog.vue'
import InboxDataTable from './InboxDataTable.vue'
import InboxDirectoryRow from './InboxDirectoryRow.vue'
import InboxAgentActivation from './InboxAgentActivation.vue'
import InboxAgentDetail from './InboxAgentDetail.vue'

const emit = defineEmits<{
  edit: [id: string]
  manage: []
  write: [actor: string]
  promote: [grant: InboxGrant]
  rights: []
}>()
const store = useInboxStore()
const delivery = useInboxDelivery()
const access = useInboxAccess()
const agents = useInboxAgents()
const t = useInboxProfileMessages()
const words = computed(() => t.value.inboxProfile)
const query = ref('')
const searchField = useTemplateRef('searchField')
const searchKey = useInboxSearchKey(searchField)
const provider = ref('')
const sort = ref(1)
const dialog = ref<'matrix' | 'team'>()
const selected = ref('')
const reviewing = ref('')
const activations = computed(() => new Map(agents.agents.map((agent) => [agent.id, agent.activation])))
const activation = computed(() => activations.value.get(reviewing.value))
watch(activation, (value) => {
  if (!value) reviewing.value = ''
})
const details = computed(() => rows.value.find((row) => row.agent.id === selected.value)?.detail)

onMounted(() => {
  void access.load()
  void agents.refresh()
})
// Baum und Profilform können sich ändern, obwohl der Inhalt der Inbox gleich bleibt.
watch(
  () => store.snapshot,
  () => void agents.refresh()
)
/** Wofür der mitgelieferte Agent da ist, sagt der Katalog, in der Sprache des Fensters und nur in der Anzeige (REL-8). */
const described = (agent: AgentProfile): AgentProfile =>
  agent.id === SHIPPED_AGENT_ID ? { ...agent, description: words.value.minimapAgent.description } : agent
function entry(agent: AgentProfile) {
  const actor = 'agent:' + agent.id
  const grant = access.snapshot?.grants.find((g) => g.requested.actor === actor && g.state === 'approved')
  const temporary = store.snapshot.profiles.some((p) => p.id === agent.id) ? undefined : grant
  const pending = delivery.snapshot.deliveries.filter((d) => d.recipient === agent.id && isOpenDelivery(d))
  const busy = pending.some((d) => d.status === 'running' || d.reason === 'claimed')
  const own = store.snapshot.profiles.some((p) => p.id === agent.id) ? undefined : agents.of(agent.id)
  const mailbox = agent.provider === 'mailbox'
  const status = displayState(
    agent,
    delivery.snapshot.settings.paused || !!delivery.snapshot.pausedAgents?.includes(agent.id),
    busy,
    ['unavailable', 'signed-out'].includes(delivery.snapshot.authStatus)
  )
  return {
    agent: own ? described(agent) : agent,
    temporary,
    status,
    // Der Status eines Minimap-Agenten kommt aus seiner Laufzeit, nicht aus der Zustellung der Inbox.
    own,
    statusText: own
      ? agentStatusText(own, words.value.minimapAgent, t.value.agentMessages.shipped)
      : words.value.availability[status],
    mailbox,
    count: pending.length + (own?.work?.filter(isOpenWork).length ?? 0),
    provider: temporary?.requested.provider ?? providerName(agent.provider, t.value)
  }
}
// Nur ein vorhandenes, gültiges Profil hat weiterhin den Detaildialog der Inbox.
const rows = computed(() => {
  const labels = words.value.minimapAgent
  const projects = new Map(agents.agents.filter((agent) => agent.project).map((agent) => [agent.id, agent]))
  const profiles = new Set(store.snapshot.profiles.map((agent) => agent.id))
  const recipients = store.recipients.flatMap((agent) => {
    // Die alte Modellfreigabe bleibt am Postfach widerrufbar, seine Details gehören weiter der Inbox.
    const project = agent.provider === 'mailbox' && profiles.has(agent.id) ? undefined : projects.get(agent.id)
    const form = project && profileForm(project, labels)
    if (project && (!form || project.status === 'behavior-invalid' || !profiles.has(agent.id))) return []
    projects.delete(agent.id)
    const detail = entry(agent)
    return [
      {
        agent: detail.agent,
        form,
        detail,
        provider: detail.provider,
        activation: detail.mailbox ? words.value.mailbox : t.value.inbox.involvement[agent.activation],
        ...(project
          ? projectState(project, labels)
          : { state: detail.own?.status ?? detail.status, statusText: detail.statusText })
      }
    ]
  })
  const resting = [...projects.values()].map((item) => {
    const current = projectState(item, labels)
    return {
      agent: { id: item.id, name: item.name, description: '@' + item.id, capabilities: [] },
      detail: undefined,
      form: profileForm(item, labels),
      provider: undefined,
      activation: current.state === 'inactive' ? undefined : labels.status.inactive,
      ...current
    }
  })
  return [...recipients, ...resting]
})
const providers = computed(() => [...new Set(rows.value.flatMap((row) => row.provider ?? []))])
const visible = computed(() => {
  const q = query.value.trim().toLowerCase()
  return rows.value
    .filter(
      ({ agent, provider: source }) =>
        (!provider.value || source === provider.value) &&
        [agent.name, agent.id, agent.description, ...(agent.capabilities ?? [])].some((s) =>
          s.toLowerCase().includes(q)
        )
    )
    .sort((a, b) => sort.value * a.agent.name.localeCompare(b.agent.name))
})
function edit() {
  const row = details.value
  if (!row) return
  selected.value = ''
  if (row.temporary) emit('promote', row.temporary)
  else emit('edit', row.agent.id)
}
function write() {
  const actor = 'agent:' + selected.value
  selected.value = ''
  emit('write', actor)
}
</script>
<template>
  <div class="agent-directory">
    <div class="control-row controls">
      <span class="search-field">
        <input
          ref="searchField"
          type="search"
          v-model="query"
          :aria-label="words.search"
          :placeholder="words.search"
          :aria-keyshortcuts="searchKey.shortcuts"
        />
        <kbd v-if="!query" class="key-hint field-key" aria-hidden="true">{{ searchKey.label }}</kbd>
      </span>
      <select v-model="provider" :aria-label="words.provider">
        <option value="">{{ words.allProviders }}</option>
        <option v-for="name in providers" :key="name">{{ name }}</option>
      </select>
      <button class="button" @click="dialog = 'team'">{{ words.newTeam }}</button>
      <button class="button" @click="dialog = 'matrix'">{{ words.matrix }}</button>
      <button class="button" @click="emit('rights')">{{ t.settingsPage.sections['inbox-communication'] }}</button>
      <button class="button quiet" @click="emit('manage')">{{ t.inbox.view.openProfiles }}</button>
    </div>
    <InboxTeamDialog v-if="dialog" :mode="dialog" @close="dialog = undefined" />
    <InboxDataTable>
      <thead>
        <tr>
          <th :aria-sort="sort === 1 ? 'ascending' : 'descending'">
            <button type="button" :aria-label="words.sort" @click="sort = -sort">{{ words.agent }} ↕</button>
          </th>
          <th>{{ words.provider }}</th>
          <th>{{ words.activation }}</th>
          <th>{{ words.status }}</th>
        </tr>
      </thead>
      <tbody>
        <InboxDirectoryRow
          v-for="row in visible"
          :key="row.agent.id"
          :row="row"
          :access="activations.get(row.agent.id)"
          @select="selected = row.agent.id"
          @review="reviewing = row.agent.id"
        />
      </tbody>
    </InboxDataTable>
    <p v-if="!visible.length">{{ t.inbox.noMatches }}</p>
    <InboxAgentActivation
      v-if="activation"
      :key="reviewing"
      :agent="reviewing"
      :access="activation"
      @close="reviewing = ''"
    />
    <InboxAgentDetail v-if="details" :row="details" @close="selected = ''" @edit="edit" @write="write" />
  </div>
</template>
<style scoped>
.agent-directory {
  overflow: auto;
  flex: 1;
  padding: 20px var(--page-inline);
}
input,
select {
  min-width: 0;
  max-width: 100%;
  font: inherit;
  padding-block: 8px;
  color: var(--text);
  background-color: var(--inset);
  border: 1px solid var(--field-line);
  border-radius: var(--radius-m);
}
.search-field {
  flex: 1 1 152px;
  max-width: min(100%, 260px);
}
input[type='search'] {
  width: 100%;
  padding-right: 64px;
}
@container inbox (max-width:900px) {
  .controls {
    gap: 6px;
    font-size: var(--text-m);
  }
  .controls .button {
    padding-inline: 7px;
    font-size: inherit;
  }
}
@container inbox (max-width:560px) {
  .agent-directory {
    padding: 12px;
  }
}
</style>
