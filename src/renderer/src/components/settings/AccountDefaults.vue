<script setup lang="ts">
/**
 * Die zwei Zeilen „Standardkonto“ unter der Kontenliste (mehrere-konten/06, C2, Q3, Q15): für alle Ordner und für diesen,
 * dort steht ohne eigene Wahl das globale. Eine Wahl speichert sofort, nur in den App-Daten.
 */
import { computed, ref, watch } from 'vue'
import type { AccountView } from '../../../../shared/accounts/account'
import type { AccountDefaults } from '../../../../shared/provider-settings'
import { useMessages } from '../../composables/use-i18n'
import { reportError } from '../../errors/report-error'
import { useEnvironmentStore } from '../../stores/environment'
import { useProviderSettingsStore } from '../../stores/provider-settings'
import SettingsRow from './SettingsRow.vue'

const props = defineProps<{ accounts: readonly AccountView[] }>()
const t = useMessages()
const store = useProviderSettingsStore()
const environment = useEnvironmentStore()
const saving = ref(false)
const failed = ref(false)

const find = (id: string | undefined) => props.accounts.find((account) => account.id === id)
/** Das Konto für alle Ordner: das gewählte, sonst das erste. */
const everywhere = computed(() => find(store.current?.account) ?? props.accounts[0])
const here = computed(() => find(store.current?.folderAccount)?.id ?? '')

async function attempt(run: () => Promise<boolean>): Promise<void> {
  saving.value = true
  failed.value = !(await run().catch((error) => {
    reportError('Standardkonto', error)
    return false
  }))
  saving.value = false
}
function save(scope: keyof AccountDefaults, event: Event): void {
  const select = event.target as HTMLSelectElement
  const id = find(select.value)?.id
  void attempt(() => store.saveDefaultAccount(scope, id)).then(() => {
    // Nicht gespeichert: Das Feld zeigt wieder, was gilt.
    if (failed.value) select.value = scope === 'account' ? (everywhere.value?.id ?? '') : here.value
  })
}
// Ein entferntes Konto ist auch kein Standardkonto mehr; das weiß der Hauptprozess.
watch(
  () => props.accounts.map(({ id }) => id).join(),
  () => void attempt(async () => !!(await store.load())),
  { immediate: true }
)
</script>

<template>
  <SettingsRow :label="t.accounts.defaultAccount" setting="default-account" scope="all">
    <select name="default-account" :value="everywhere?.id" :disabled="saving" @change="save('account', $event)">
      <option v-for="account in accounts" :key="account.id" :value="account.id">{{ account.name }}</option>
    </select>
  </SettingsRow>
  <SettingsRow
    v-if="environment.environment"
    :label="t.accounts.defaultAccount"
    setting="default-account-folder"
    scope="folder"
  >
    <select name="default-account-folder" :value="here" :disabled="saving" @change="save('folderAccount', $event)">
      <option value="">{{ everywhere?.name }}</option>
      <option v-for="account in accounts" :key="account.id" :value="account.id">{{ account.name }}</option>
    </select>
  </SettingsRow>
  <p v-if="failed" class="settings-section-state error" role="alert">{{ t.accounts.reasons.unsaved }}</p>
</template>
