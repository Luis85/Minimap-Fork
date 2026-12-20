<script setup lang="ts">
/**
 * Abschnitt *Zugriff* der Gruppe „MCP-Server“ der Einstellungen (agenten-zugriff/17, Q2, Q3, Q9, Clickdummy 04), nach
 * *Server*: oben dieselbe Liste wie in der Statusleiste, darunter „Vorab erteilt“ je Minimap-Agent der Umgebung und je
 * bekanntem Client. Eigene Agenten haben kein „Aus“: Sie lesen die Ansicht immer (Q2), abschalten geht nur mit
 * „Seite mitsenden“ je Fenster. Ein vorab erteilter Zugriff gilt, bis der Nutzer ihn ändert oder beendet.
 */
import { computed, onBeforeUnmount, useId } from 'vue'
import { ACCESS_LEVELS, type AccessLevel } from '../../../../shared/agent-api/access'
import { holderKey } from '../../../../shared/agent-api/caller'
import type { PreGrantRow, WindowGrant } from '../../../../shared/agent-api/access-overview'
import { preGrantOptions } from '../../agent-access/access-view'
import { useFollowers } from '../../composables/use-followers'
import { useMessages } from '../../composables/use-i18n'
import { useNow } from '../../composables/use-now'
import { useAgentAccessStore } from '../../stores/agent-access'
import { useEnvironmentStore } from '../../stores/environment'
import SettingsRow from '../settings/SettingsRow.vue'
import AccessList from './AccessList.vue'

const store = useAgentAccessStore()
const environments = useEnvironmentStore()
useFollowers([{ follow: () => store.follow() }])
onBeforeUnmount(store.showPreGrants())
const t = useMessages()
const now = useNow()
const id = useId()
const folder = computed(() => environments.environment?.name ?? '')

const groups = computed(() =>
  (['agent', 'client'] as const)
    .map((kind) => ({
      kind,
      title: kind === 'agent' ? t.value.agentAccess.settings.agents : t.value.agentAccess.settings.clients,
      rows: store.preGrants.filter((row) => row.holder.kind === kind),
      options: preGrantOptions(kind)
    }))
    .filter((group) => group.rows.length)
)

/** Ein gespeichertes „Aus“ eines eigenen Agenten zeigt die Ansicht, die er trotzdem hat. */
const shownLevel = (row: PreGrantRow): AccessLevel =>
  row.holder.kind === 'agent' && row.level === 'off' ? 'view' : row.level

function change(row: PreGrantRow, event: Event): void {
  const value = (event.target as HTMLSelectElement).value
  const level = ACCESS_LEVELS.find((one) => one === value)
  if (level) void store.setPreGrant(row.holder, level)
}

function end(grant: WindowGrant): void {
  void store.revoke(grant.holder)
}
</script>

<template>
  <section class="access-settings" :aria-labelledby="id" data-section="access">
    <h3 :id="id">{{ t.agentAccess.settings.section }}</h3>
    <h4>{{ t.agentAccess.settings.active }}</h4>
    <AccessList :grants="store.access.grants" :folder="folder" :now="now" @end="end" />
    <h4>{{ t.agentAccess.settings.pregrant }}</h4>
    <div v-for="group in groups" :key="group.kind" class="pregrants" role="group" :aria-label="group.title">
      <h5>{{ group.title }}</h5>
      <SettingsRow
        v-for="row in group.rows"
        :key="holderKey(row.holder)"
        :label="row.name"
        :setting="`access-${holderKey(row.holder)}`"
      >
        <select :value="shownLevel(row)" @change="change(row, $event)">
          <option v-for="option in group.options" :key="option.value" :value="option.value">
            {{ option.label }}
          </option>
        </select>
      </SettingsRow>
    </div>
    <p v-if="!groups.length" class="settings-empty">{{ t.agentAccess.settings.none }}</p>
  </section>
</template>

<style scoped>
.access-settings {
  margin-top: 8px;
}

h4 {
  margin: 14px 0 4px;
  color: var(--muted);
  font-size: var(--text-s);
  font-weight: 600;
}

h5 {
  margin: 10px 0 0;
  color: var(--muted);
  font-size: var(--text-s);
  font-weight: 400;
}
</style>
