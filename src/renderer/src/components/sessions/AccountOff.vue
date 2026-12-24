<script setup lang="ts">
/** „Konto in diesem Projekt aus“ an Kachel, Fußzeile und Chat (mehrere-konten/19, D20); sonst steht hier nichts. */
import { computed } from 'vue'
import { choiceAllows } from '../../../../shared/accounts/instance'
import { useMessages } from '../../composables/use-i18n'
import { accountOf, type AccountOwner } from '../../sessions/session-identity'
import { useProviderSettingsStore } from '../../stores/provider-settings'

const props = defineProps<{ session: AccountOwner }>()
const settings = useProviderSettingsStore()
const word = useMessages()
const off = computed(() => !choiceAllows(settings.current?.folderAccounts, accountOf(props.session)))
</script>

<template>
  <span v-if="off" class="account-off">{{ word.failures.refusals['account-off'] }}</span>
</template>

<style scoped>
/* Das Wort kürzt nie: Es sagt, warum die Session nicht weitergeht. */
.account-off {
  flex: none;
  color: var(--muted);
}
</style>
