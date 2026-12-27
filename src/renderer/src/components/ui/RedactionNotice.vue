<script setup lang="ts">
import { useMessages } from '../../composables/use-i18n'
import { useSettingsStore } from '../../stores/settings'
import { targets } from '../../../../shared/provider-settings'

defineProps<{ provider: string }>()
const messages = useMessages()
const settings = useSettingsStore()
</script>

<template>
  <p
    v-if="settings.standing.redactionActive && provider !== targets.ollama.instanceId"
    role="status"
    class="redaction-notice"
  >
    {{ messages.settingsPage.harness.redactionScope }}
  </p>
</template>

<style scoped>
.redaction-notice {
  margin: 6px 0;
  padding: 4px 8px;
  border-inline-start: 3px solid var(--accent);
  color: var(--text);
  line-height: 1.4;
  overflow-wrap: anywhere;
}
</style>
