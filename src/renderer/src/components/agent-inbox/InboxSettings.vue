<script setup lang="ts">
import { computed } from 'vue'
import { inboxSections, type InboxPreferences as Preferences } from '../../../../shared/agent-inbox/view-memory'
import { useMessages } from '../../composables/use-i18n'
import { useSidebarActions } from '../../composables/use-sidebar-actions'
import { useInboxViewStore } from '../../stores/inbox-view'
import InboxCommunicationSettings from './InboxCommunicationSettings.vue'
import InboxBackground from './InboxBackground.vue'
import InboxAlerts from './InboxAlerts.vue'
import InboxExchange from './InboxExchange.vue'
import InboxDiagnosis from './InboxDiagnosis.vue'
import InboxOrganization from './InboxOrganization.vue'
import InboxPreferences from './InboxPreferences.vue'
import InboxProjectSetup from './InboxProjectSetup.vue'
import InboxMigration from './InboxMigration.vue'
import InboxExecutionSettings from './InboxExecutionSettings.vue'

const memory = useInboxViewStore()
const actions = useSidebarActions()
const t = useMessages()
const words = computed(() => t.value.inbox.view)
const section = computed({
  get: () => memory.preferences.section,
  set: (section: Preferences['section']) => memory.configure({ section })
})
const available = inboxSections
</script>
<template>
  <div class="settings-layout">
    <nav :aria-label="t.inbox.settings">
      <button
        v-for="name in available"
        :key="name"
        :data-section="name"
        :aria-current="section === name ? 'page' : undefined"
        @click="section = name"
      >
        {{ words.sections[name] }}
      </button>
    </nav>
    <div class="settings-content">
      <select v-model="section" :aria-label="t.inbox.settings">
        <option v-for="name in available" :key="name" :value="name">{{ words.sections[name] }}</option>
      </select>
      <div class="settings-inner">
        <h2>{{ words.sections[section] }}</h2>
        <template v-if="section === 'general'">
          <h3 class="inbox-settings-heading">{{ words.messages }}</h3>
          <InboxPreferences />
          <InboxOrganization />
          <InboxBackground />
          <InboxProjectSetup />
        </template>
        <InboxExecutionSettings v-else-if="section === 'limits'" />
        <InboxCommunicationSettings v-else-if="section === 'rights'" />
        <template v-else-if="section === 'mcp'">
          <!-- Die MCP-Konfiguration steht seit mcp-server/09 in der Gruppe „MCP-Server“; die Zugriffe bleiben (Q28). -->
          <p class="mcp-settings">
            <button type="button" class="button" data-link="mcp-server" @click="actions.settings('mcp-server')">
              {{ words.mcpSettings }}
            </button>
          </p>
          <InboxCommunicationSettings connections-only />
        </template>
        <template v-else-if="section === 'files'">
          <InboxProjectSetup />
          <h3 class="inbox-settings-heading">{{ words.migration }}</h3>
          <InboxMigration />
          <InboxExchange />
        </template>
        <InboxAlerts v-else-if="section === 'alerts'" />
        <InboxDiagnosis v-else-if="section === 'diagnosis'" />
      </div>
    </div>
  </div>
</template>
<style scoped>
.settings-layout {
  display: grid;
  grid-template-columns: 232px minmax(0, 1fr);
  flex: 1;
  min-height: 0;
}
nav {
  border-right: 1px solid var(--line);
  padding: 20px 10px;
  overflow: auto;
}
nav button {
  display: block;
  width: 100%;
  margin-bottom: 3px;
  color: var(--muted);
  background: none;
  line-height: 1.4;
  padding: 8px 10px;
  min-height: 36px;
  border: 0;
  border-radius: var(--radius-m);
  font: inherit;
  text-align: left;
  cursor: pointer;
}
nav button:hover {
  background: var(--hover);
}
nav button[aria-current] {
  background: var(--selected);
  color: var(--text);
  font-weight: 600;
}
.settings-content {
  min-width: 0;
  overflow: auto;
  padding: 26px var(--page-inline);
}
.settings-inner {
  max-width: 690px;
  overflow-wrap: anywhere;
}
h2 {
  font-size: var(--text-l);
  margin: 0 0 18px;
}
select {
  display: none;
}
.mcp-settings {
  margin: 0 0 20px;
}
@container inbox (max-width:760px) {
  .settings-layout {
    display: flex;
    flex-direction: column;
  }
  nav,
  h2 {
    display: none;
  }
  select {
    display: block;
    width: 100%;
    background-color: var(--inset);
    color: var(--text);
    font: inherit;
    padding-block: 8px;
    border: 1px solid var(--field-line);
    border-radius: var(--radius-m);
  }
  .settings-content {
    padding: 16px;
  }
  .mcp-settings {
    margin-top: 16px;
  }
}
</style>
