<script setup lang="ts">
/**
 * Bei Codex die RPC-Werte des Wegs unter dem Aufruf (cli-aufrufe/10, Q7): nur lesend, je gewähltem Profil.
 */
import { computed } from 'vue'
import type { ProfileId } from '../../../../shared/cli-calls/types'
import { useMessages } from '../../composables/use-i18n'
import { wordParts } from '../../settings/call-view'
import SettingsRow from './SettingsRow.vue'

const props = defineProps<{ rpc: [string, string][]; profiles: ProfileId[] }>()
const profile = defineModel<ProfileId | undefined>('profile')
const t = useMessages()
const words = computed(() => t.value.cliCalls.view)
const rows = computed(() => props.rpc.map(([name, value]) => ({ name, parts: wordParts(value) })))
</script>

<template>
  <SettingsRow v-if="profiles.length" :label="words.profile" setting="call-profile">
    <select v-model="profile" name="call-profile">
      <option :value="undefined">–</option>
      <option v-for="id in profiles" :key="id" :value="id">{{ t.nativeOptions.profiles[id] }}</option>
    </select>
  </SettingsRow>
  <dl class="call-rpc">
    <div v-for="row in rows" :key="row.name" class="call-rpc-row">
      <dt>
        <code>{{ row.name }}</code>
      </dt>
      <dd>
        <code><span v-for="(part, at) in row.parts" :key="at" :data-kind="part.kind">{{ part.text }}</span></code>
        <span class="state">{{ words.states.fixed }}</span>
      </dd>
    </div>
  </dl>
</template>

<style scoped>
.call-rpc {
  display: grid;
  margin: 0;
}

.call-rpc-row {
  display: grid;
  gap: 2px;
  padding: 8px 0;
  border-bottom: 1px solid var(--line);
}

.call-rpc dt code,
.call-rpc dd code {
  font: var(--text-s) / 1.4 var(--mono);
  overflow-wrap: anywhere;
}

.call-rpc dd {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 16px;
  min-width: 0;
  margin: 0;
}

.call-rpc dd code {
  min-width: 0;
}

.call-rpc [data-kind='placeholder'] {
  color: var(--muted);
}

.call-rpc .state {
  color: var(--muted);
  font-size: var(--text-s);
}
</style>
