<script setup lang="ts">
/**
 * Abschnitt „Anbieter › Vorgaben“ (app-rahmen/83, Entscheidung 4): Vorgaben, Tastenkürzel, Installationen und Regeln
 * für diesen Ordner in Zeilen, ohne „Speichern“. Jede Änderung schreibt kurz danach über den echten Entwurf
 * (`use-provider-draft.ts`); schaltet sie eine Installation ab, fragt die Seite in einer Zeile darunter, und „Abbrechen“
 * lädt den gespeicherten Stand zurück. Verbindungen und Diagnose stehen im Abschnitt daneben.
 */
import { computed, nextTick, watch } from 'vue'
import { commandKeys } from '@src/shared/commands'
import { keyLabel } from '@src/shared/command-keys'
import { sameTarget, targets } from '@src/shared/provider-settings'
import type { ProviderTarget } from '@src/shared/sessions/provider-offer'
import { providerSlots } from '@src/shared/settings'
import { api } from '@src/renderer/src/app/api'
import { useMessages } from '@src/renderer/src/composables/use-i18n'
import { useProviderDraft } from '@src/renderer/src/composables/use-provider-draft'
import { providerName } from '@src/renderer/src/sessions/session-identity'
import { useProviderSettingsStore } from '@src/renderer/src/stores/provider-settings'
import SettingsRow from './SettingsRow.vue'
import { words } from './texte'

const t = useMessages()
const p = computed(() => t.value.providerSettings)
const w = computed(() => words())
const store = useProviderSettingsStore()
const { draft, actions, problem, saving, confirming, saved, load, save } = useProviderDraft()

const label = (target: ProviderTarget): string => `${providerName(target.instanceId, p.value)} · ${p.value[target.kind]}`
const choices = computed(() =>
  store.choices.filter((item) => draft.value?.direct || !sameTarget(item, targets.direct))
)
const instances = computed(() => [...new Set(store.choices.map((item) => item.instanceId))])

function toggle(id: ProviderTarget['instanceId']): void {
  const ids = draft.value?.disabled
  if (!ids) return
  if (ids.includes(id)) ids.splice(ids.indexOf(id), 1)
  else ids.push(id)
}

function manage(): void {
  if (!draft.value) return
  draft.value.policy = draft.value.policy
    ? null
    : { trusted: false, autonomous: false, handoffs: false, readOnly: true }
}

/** Sofort speichern: kurz nach der letzten Änderung, nie während der Rückfrage. */
let timer: ReturnType<typeof setTimeout> | undefined
/** Ein neu geladener Entwurf (Laden, nach dem Speichern) ist keine Änderung. */
let loaded = draft.value
watch(
  [draft, actions],
  () => {
    if (draft.value !== loaded) return void (loaded = draft.value)
    if (confirming.value || saving.value) return
    clearTimeout(timer)
    timer = setTimeout(() => void save(), 250)
  },
  { deep: true }
)
watch(confirming, async (open) => {
  if (!open) return
  await nextTick()
  document.querySelector('.settings-confirm')?.scrollIntoView({ block: 'nearest' })
})
const policyRows = ['trusted', 'readOnly', 'autonomous', 'handoffs'] as const
const policyLabel = (key: (typeof policyRows)[number]): string =>
  key === 'autonomous' ? p.value.automation : p.value[key]
</script>

<template>
  <template v-if="draft">
    <SettingsRow :label="p.defaultProvider" setting="default-provider">
      <select v-model="draft.primary">
        <option v-for="item in choices" :key="label(item)" :value="item">{{ label(item) }}</option>
      </select>
    </SettingsRow>
    <SettingsRow :label="p.defaultProvider" setting="folder-provider" folder>
      <select v-model="draft.folder">
        <option :value="null">{{ p.inherit }}</option>
        <option v-for="item in choices" :key="label(item)" :value="item">{{ label(item) }}</option>
      </select>
    </SettingsRow>
    <SettingsRow :label="p.remember" setting="remember">
      <input v-model="draft.remember" type="checkbox" />
    </SettingsRow>

    <h2 data-setting="shortcuts">{{ p.shortcuts }}</h2>
    <SettingsRow
      v-for="slot in providerSlots"
      :key="slot"
      :label="keyLabel(commandKeys(api.host.id, slot))"
      :setting="`shortcut-${slot}`"
    >
      <select v-model="actions[slot]">
        <option :value="undefined">{{ p.unset }}</option>
        <option value="dialog">{{ t.sessionDialogs.newSession.title }}</option>
        <option v-for="item in choices" :key="label(item)" :value="item">{{ label(item) }}</option>
      </select>
    </SettingsRow>

    <h2 data-setting="installations">{{ p.installations }}</h2>
    <SettingsRow v-for="id in instances" :key="id" :label="providerName(id, p)" :setting="`instance-${id}`">
      <span class="state">{{ draft.disabled.includes(id) ? p.inactive : p.active }}</span>
      <input type="checkbox" :checked="!draft.disabled.includes(id)" @change="toggle(id)" />
    </SettingsRow>
    <SettingsRow v-if="store.supportsDirect" :label="p.direct" setting="direct">
      <input v-model="draft.direct" type="checkbox" />
    </SettingsRow>
    <div v-if="confirming" class="settings-confirm" @keydown.escape.stop="load">
      <span role="alert">{{ p.confirmation }}</span>
      <button class="button quiet" type="button" @click="load">{{ t.sessionDialogs.cancel }}</button>
      <button class="button danger" type="button" :disabled="saving" @click="save(true)">{{ p.confirm }}</button>
    </div>

    <h2 data-setting="policy">{{ p.trust }}</h2>
    <SettingsRow :label="p.managed" setting="managed" folder>
      <input type="checkbox" :checked="!!draft.policy" @change="manage" />
    </SettingsRow>
    <template v-if="draft.policy">
      <SettingsRow v-for="key in policyRows" :key="key" :label="policyLabel(key)" :setting="`policy-${key}`" folder>
        <input v-model="draft.policy[key]" type="checkbox" />
      </SettingsRow>
    </template>
    <p v-if="saved" class="settings-saved" role="status">{{ w.saved }}</p>
  </template>
  <p v-else-if="!problem" role="status">{{ p.waiting }}</p>
  <p v-if="problem" class="problem">
    <span role="alert">{{ p[problem] }}</span>
    <button v-if="problem === 'stale'" type="button" class="button" @click="load">{{ t.browser.reload }}</button>
  </p>
</template>
