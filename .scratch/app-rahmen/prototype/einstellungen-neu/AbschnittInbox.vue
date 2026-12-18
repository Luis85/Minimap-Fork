<script setup lang="ts">
/**
 * Die Abschnitte der Gruppe „Inbox“ (app-rahmen/83, Entscheidungen 1 und 6): die echten Teile der Inbox-Einstellungen,
 * je Abschnitt ein Zuhause. Neu sind die Dichte als Zeile ohne die Breitenregler und die Grenzen als Zahlenfelder, die
 * beim Verlassen gelten; Pausieren und Notstopp stehen hier nicht. In „Verbindungen“ blendet der Clickdummy die
 * Zugriffe aus, die schon unter „Kommunikation“ stehen; beim Bau verliert `InboxConnections.vue` sie.
 */
import { computed } from 'vue'
import { useMessages } from '@src/renderer/src/composables/use-i18n'
import { useInboxDelivery } from '@src/renderer/src/stores/inbox-delivery'
import { useInboxViewStore } from '@src/renderer/src/stores/inbox-view'
import InboxAlerts from '@src/renderer/src/components/agent-inbox/InboxAlerts.vue'
import InboxBackground from '@src/renderer/src/components/agent-inbox/InboxBackground.vue'
import InboxCommunicationSettings from '@src/renderer/src/components/agent-inbox/InboxCommunicationSettings.vue'
import InboxConnections from '@src/renderer/src/components/agent-inbox/InboxConnections.vue'
import InboxDiagnosis from '@src/renderer/src/components/agent-inbox/InboxDiagnosis.vue'
import InboxExchange from '@src/renderer/src/components/agent-inbox/InboxExchange.vue'
import InboxMigration from '@src/renderer/src/components/agent-inbox/InboxMigration.vue'
import InboxOrganization from '@src/renderer/src/components/agent-inbox/InboxOrganization.vue'
import InboxProjectSetup from '@src/renderer/src/components/agent-inbox/InboxProjectSetup.vue'
import '@src/renderer/src/components/agent-inbox/inbox-view.css'
import type { SectionId } from './abschnitte'
import SettingsRow from './SettingsRow.vue'
import { words } from './texte'

defineProps<{ section: SectionId }>()
const t = useMessages()
const w = computed(() => words())
const memory = useInboxViewStore()
const delivery = useInboxDelivery()
const settings = computed(() => delivery.snapshot.settings)

const limits = [
  { key: 'concurrent', min: 1, max: 32 },
  { key: 'activations', min: 1, max: 100 },
  { key: 'delegations', min: 0, max: 100 },
  { key: 'turnMinutes', min: 1, max: 1440 },
  { key: 'chainMinutes', min: 1, max: 1440 },
  { key: 'hourly', min: 1, max: 1000, optional: true },
  { key: 'perAgent', min: 1, max: 1000, optional: true },
  { key: 'activeChains', min: 1, max: 100, optional: true },
  { key: 'queue', min: 1, max: 1000, optional: true }
] as const
type LimitKey = (typeof limits)[number]['key']
const shown = (key: LimitKey): number | '' => settings.value[key] || ''

/** Eine Grenze gilt beim Verlassen des Feldes, wenn sie gültig ist (Entscheidung 4). */
function setLimit(key: LimitKey, event: Event): void {
  const field = event.target
  if (!(field instanceof HTMLInputElement) || !field.checkValidity()) return
  const next = { ...settings.value, [key]: field.valueAsNumber }
  // Eine leere freie Grenze heißt „Ohne Grenze“.
  if (field.value === '') delete next[key]
  void delivery.configure(next)
}
</script>

<template>
  <template v-if="section === 'inbox-messages'">
    <SettingsRow :label="w.density" setting="density" group>
      <span class="segmented" role="group" :aria-label="w.density">
        <button
          v-for="name in ['standard', 'compact'] as const"
          :key="name"
          type="button"
          :aria-pressed="memory.preferences.compact === (name === 'compact')"
          @click="memory.configure({ compact: name === 'compact' })"
        >
          {{ t.inbox.view[name] }}
        </button>
      </span>
    </SettingsRow>
    <InboxOrganization />
    <InboxBackground />
  </template>
  <template v-else-if="section === 'inbox-limits'">
    <div data-setting="limits">
      <SettingsRow
        v-for="limit in limits"
        :key="limit.key"
        :label="t.inbox.delivery.settings.fields[limit.key]"
        :setting="`limit-${limit.key}`"
      >
        <input
          type="number"
          :required="!('optional' in limit)"
          :min="limit.min"
          :max="limit.max"
          :value="shown(limit.key)"
          :placeholder="'optional' in limit ? w.noLimit : undefined"
          @change="setLimit(limit.key, $event)"
        />
      </SettingsRow>
    </div>
  </template>
  <div v-else-if="section === 'inbox-rights'" data-setting="trust">
    <InboxCommunicationSettings />
  </div>
  <div v-else-if="section === 'inbox-alerts'" data-setting="alerts">
    <InboxAlerts />
  </div>
  <div v-else-if="section === 'inbox-mcp'" class="inbox-mcp">
    <InboxConnections />
  </div>
  <template v-else-if="section === 'inbox-files'">
    <InboxProjectSetup />
    <h2>{{ t.inbox.view.migration }}</h2>
    <InboxMigration />
    <InboxExchange />
  </template>
  <div v-else-if="section === 'inbox-diagnosis'" class="inbox-diagnosis-draft">
    <InboxDiagnosis />
  </div>
</template>

<style>
/* Die Zugriffe stehen unter „Kommunikation“ (Entscheidung 6). */
.inbox-mcp > .inbox-access {
  display: none;
}
/* „Unbekannt“ ist kein „braucht dich“ (DESIGN.md, The Colour Is State). */
.inbox-diagnosis-draft .warning {
  color: var(--muted);
}
</style>
