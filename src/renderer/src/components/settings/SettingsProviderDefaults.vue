<script setup lang="ts">
/**
 * Abschnitt „Anbieter › Vorgaben“ (app-rahmen/86, Entscheidungen 4, 9 und 16; Entwurf aus app-rahmen/83): Standard-
 * Anbieter, Tastenkürzel, Installationen und Regeln für diesen Ordner in Zeilen, ohne „Speichern“. Jede Änderung
 * schreibt kurz danach über den Entwurf (`use-provider-draft.ts`, `use-provider-autosave.ts`); schaltet sie eine
 * Installation ab, fragt der Abschnitt direkt unter ihrer Zeile (`use-disable-question.ts`). Verbindungen und Diagnose
 * stehen im Abschnitt daneben (`SettingsProviderChecks.vue`).
 */
import { computed } from 'vue'
import { keyLabel } from '../../../../shared/command-keys'
import { commandKeys } from '../../../../shared/commands'
import { sameTarget, targets } from '../../../../shared/provider-settings'
import type { ProviderTarget } from '../../../../shared/sessions/provider-offer'
import { providerSlots } from '../../../../shared/settings'
import { api } from '../../app/api'
import { useDisableQuestion } from '../../composables/use-disable-question'
import { useMessages } from '../../composables/use-i18n'
import { useProviderAutosave } from '../../composables/use-provider-autosave'
import { useProviderDraft } from '../../composables/use-provider-draft'
import { providerName } from '../../sessions/session-identity'
import { useProviderSettingsStore } from '../../stores/provider-settings'
import ProviderDisableQuestion from './ProviderDisableQuestion.vue'
import SettingsRow from './SettingsRow.vue'

const t = useMessages()
const p = computed(() => t.value.providerSettings)
const s = computed(() => t.value.settingsPage)
const store = useProviderSettingsStore()
const entry = useProviderDraft()
const { draft, actions, problem, saving, confirming, load } = entry
const question = useDisableQuestion(entry, useProviderAutosave(entry))

const label = (target: ProviderTarget): string =>
  `${providerName(target.instanceId, p.value)} · ${p.value[target.kind]}`
const choices = computed(() => store.choices.filter((item) => draft.value?.direct || !sameTarget(item, targets.direct)))
const instances = computed(() => [...new Set(store.choices.map((item) => item.instanceId))])

function stateOf(id: ProviderTarget['instanceId']): string {
  if (question.isWaiting(id)) return s.value.pending
  return draft.value?.disabled.includes(id) ? p.value.inactive : p.value.active
}

/** An mit vorsichtigen Rechten, aus ohne Regeln. */
function manage(): void {
  if (!draft.value) return
  draft.value.policy = draft.value.policy
    ? null
    : { trusted: false, autonomous: false, handoffs: false, readOnly: true }
}
const policyRows = ['trusted', 'readOnly', 'autonomous', 'handoffs'] as const
const policyLabel = (key: (typeof policyRows)[number]): string =>
  key === 'autonomous' ? p.value.automation : p.value[key]
</script>

<template>
  <template v-if="draft">
    <SettingsRow :label="p.defaultProvider" setting="default-provider" scope="all">
      <select v-model="draft.primary">
        <option v-for="item in choices" :key="label(item)" :value="item">{{ label(item) }}</option>
      </select>
    </SettingsRow>
    <SettingsRow :label="p.defaultProvider" setting="folder-provider" scope="folder">
      <select v-model="draft.folder">
        <option :value="null">{{ p.inherit }}</option>
        <option v-for="item in choices" :key="label(item)" :value="item">{{ label(item) }}</option>
      </select>
    </SettingsRow>
    <SettingsRow :label="p.remember" setting="remember">
      <input v-model="draft.remember" type="checkbox" />
    </SettingsRow>

    <h2 class="with-action" data-setting="shortcuts">{{ p.shortcuts }}<span class="scope">{{ s.allFolders }}</span></h2>
    <SettingsRow
      v-for="slot in providerSlots"
      :key="slot"
      :label="keyLabel(commandKeys(api.host.id, slot))"
      :setting="`shortcut-${slot}`"
    >
      <select v-model="actions[slot]">
        <option :value="undefined">{{ p.unset }}</option>
        <option value="dialog">{{ t.sessionDialogs.newSession.title }}</option>
        <option value="settings">{{ p.title }}</option>
        <option v-for="item in choices" :key="label(item)" :value="item">{{ label(item) }}</option>
      </select>
    </SettingsRow>

    <h2 class="with-action" data-setting="installations">
      {{ p.installations }}<span class="scope">{{ s.allFolders }}</span>
    </h2>
    <template v-for="id in instances" :key="id">
      <SettingsRow :label="providerName(id, p)" :setting="`instance-${id}`">
        <span class="state">{{ stateOf(id) }}</span>
        <input type="checkbox" :checked="!draft.disabled.includes(id)" @change="question.toggle(id)" />
      </SettingsRow>
      <ProviderDisableQuestion
        v-if="question.asking.value === id"
        :question="s.disableQuestion(providerName(id, p))"
        :saving="saving"
        @cancel="question.cancel"
        @confirm="question.confirm"
      />
    </template>
    <SettingsRow v-if="store.supportsDirect" :label="p.direct" setting="direct">
      <input v-model="draft.direct" type="checkbox" />
    </SettingsRow>
    <ProviderDisableQuestion
      v-if="confirming && !question.asking.value"
      :question="p.confirmation"
      :saving="saving"
      @cancel="question.cancel"
      @confirm="question.confirm"
    />

    <h2 class="with-action" data-setting="policy">{{ s.rules }}<span class="scope">{{ s.folderScope }}</span></h2>
    <SettingsRow :label="p.managed" setting="managed">
      <input type="checkbox" :checked="!!draft.policy" @change="manage" />
    </SettingsRow>
    <template v-if="draft.policy">
      <SettingsRow v-for="key in policyRows" :key="key" :label="policyLabel(key)" :setting="`policy-${key}`">
        <input v-model="draft.policy[key]" type="checkbox" />
      </SettingsRow>
    </template>
  </template>
  <p v-else-if="!problem" role="status">{{ p.waiting }}</p>
  <p v-if="problem" class="provider-problem">
    <span role="alert">{{ p[problem] }}</span>
    <button v-if="problem === 'stale'" type="button" class="button reload" @click="load">{{ t.browser.reload }}</button>
  </p>
</template>

<style scoped>
.provider-problem {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  margin: 16px 0 0;
}

.provider-problem [role='alert'] {
  color: var(--red);
}
</style>
