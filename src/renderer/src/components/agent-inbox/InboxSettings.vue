<script setup lang="ts">
import { ref, computed } from 'vue'
import { inboxSections, type InboxPreferences as Preferences } from '../../../../shared/agent-inbox/view-memory'
import { useMessages } from '../../composables/use-i18n'
import { useInboxViewStore } from '../../stores/inbox-view'
import { useInboxDelivery } from '../../stores/inbox-delivery'
import { useDialogsStore } from '../../stores/dialogs'
import InboxCommunicationSettings from './InboxCommunicationSettings.vue'
import InboxDiagnosis from './InboxDiagnosis.vue'
import InboxPreferences from './InboxPreferences.vue'
import InboxConnections from './InboxConnections.vue'
import InboxProjectSetup from './InboxProjectSetup.vue'
import InboxMigration from './InboxMigration.vue'
import InboxDeliverySettings from './InboxDeliverySettings.vue'

const memory = useInboxViewStore()
const delivery = useInboxDelivery()
const dialogs = useDialogsStore()
const t = useMessages()
const words = computed(() => t.value.inbox.view)
const section = computed({
  get: () => memory.preferences.section,
  set: (section: Preferences['section']) => memory.configure({ section })
})
const available = inboxSections.filter((id) => id !== 'alerts')
const active = computed(() => delivery.snapshot.deliveries.filter((d) => d.status === 'running'))
const settings = computed(() => delivery.snapshot.settings)
const fields = ['concurrent', 'activations', 'delegations', 'turnMinutes', 'chainMinutes'] as const
const edit = ref(false)
const failed = ref(false)
const busy = ref(false)

async function pause() {
  busy.value = true
  failed.value = 'reason' in (await delivery.configure({ ...settings.value, paused: !settings.value.paused }))
  busy.value = false
}
async function stop() {
  const running = active.value
  if (
    !(await dialogs.confirm({
      title: words.value.confirmStop,
      body: words.value.current + ' · ' + running.length,
      action: t.value.inbox.delivery.actions.stop,
      name: 'inbox-stop-all'
    }))
  )
    return
  busy.value = true
  const results = await Promise.all(running.map(({ id }) => delivery.control({ id, action: 'stop' })))
  failed.value = results.some((result) => 'reason' in result)
  busy.value = false
}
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
          <h3>{{ words.messages }}</h3>
          <InboxPreferences />
          <InboxProjectSetup />
        </template>
        <template v-else-if="section === 'limits'">
          <div class="row">
            {{ settings.paused ? t.inbox.delivery.settings.paused : words.starts }}
            <button class="button" :disabled="busy" @click="pause">
              {{ settings.paused ? words.resume : words.pause }}
            </button>
          </div>
          <div class="row">
            {{ words.current }} · {{ active.length }}
            <button class="button" :disabled="busy || !active.length" @click="stop">{{ words.stop }}</button>
          </div>
          <h3>{{ t.inbox.delivery.settings.limits }}</h3>
          <div v-for="key in fields" :key="key" class="row">
            <span>{{ t.inbox.delivery.settings.fields[key] }}</span>{{ settings[key] }}
          </div>
          <button class="button" @click="edit = true">{{ words.editLimits }}</button>
          <InboxDeliverySettings v-if="edit" @close="edit = false" />
          <p v-if="failed" role="alert">{{ t.inbox.delivery.commandFailed }}</p>
        </template>
        <InboxCommunicationSettings v-else-if="section === 'rights'" />
        <InboxConnections v-else-if="section === 'mcp'" />
        <template v-else-if="section === 'files'">
          <InboxProjectSetup />
          <h3>{{ words.migration }}</h3>
          <InboxMigration />
        </template>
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
h3 {
  margin: 24px 0 6px;
  padding-bottom: 10px;
  border-bottom: 1px solid var(--line);
  font-size: var(--text-base);
}
.row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  min-height: 50px;
  padding: 8px 0;
  font-variant-numeric: tabular-nums;
}
.row + .row {
  border-top: 1px solid var(--line);
}
select {
  display: none;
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
    background: var(--inset);
    color: var(--text);
    font: inherit;
    padding: 8px;
    border: 1px solid var(--field-line);
    border-radius: var(--radius-m);
  }
  .settings-content {
    padding: 16px;
  }
}
</style>
