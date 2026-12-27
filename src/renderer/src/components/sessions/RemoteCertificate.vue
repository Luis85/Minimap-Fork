<script setup lang="ts">
/**
 * Ein Zertifikat, das dieses Profil nicht kennt (agenten-zugriff/63): Der Dialog nennt es als Wort, zeigt beide
 * Fingerabdrücke und übernimmt genau das gezeigte. Bis dahin startet Remote Control nicht.
 */
import { computed } from 'vue'
import type { CertificateChange } from '../../../../shared/agent-api/remote-certificate'
import { remoteText } from '../../../../shared/i18n/remote'
import { currentLanguage } from '../../composables/use-i18n'
defineProps<{ change: CertificateChange; pending: boolean }>()
const emit = defineEmits<{ accept: [fingerprint: string] }>()
const t = computed(() => remoteText(currentLanguage()))
</script>
<template>
  <div>
    <p role="alert">{{ t['certificate-changed'] }}</p>
    <p>{{ t.certificateChange.ask }}</p>
    <small>{{ t.certificateChange.now }}</small>
    <code>{{ change.fingerprint }}</code>
    <p v-if="change.custom">{{ t.custom }}</p>
    <template v-if="change.known">
      <small>{{ t.certificateChange.before }}</small>
      <code>{{ change.known }}</code>
    </template>
    <p v-else>{{ t.certificateChange.unknown }}</p>
    <button
      type="button"
      class="button"
      :aria-disabled="pending || undefined"
      @click="emit('accept', change.fingerprint)"
    >
      {{ t.certificateChange.accept }}
    </button>
  </div>
</template>
<style scoped>
code {
  display: block;
  user-select: text;
  overflow-wrap: anywhere;
}
p,
code {
  margin-block: 8px;
}
[role='alert'] {
  font-weight: 600;
}
</style>
