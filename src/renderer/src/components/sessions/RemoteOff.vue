<script setup lang="ts">
/** Der Dialog von Remote Control, solange es aus ist: was es freigibt, ein unbekanntes Zertifikat und die Geräte. */
import { computed } from 'vue'
import { remoteText } from '../../../../shared/i18n/remote'
import type { RemoteSettings, RemoteStock } from '../../../../shared/remote/settings'
import { currentLanguage } from '../../composables/use-i18n'
import RemoteCertificate from './RemoteCertificate.vue'
import RemoteDevices from './RemoteDevices.vue'
/** `ends`: Die Freigabe endet mit der App; sonst beginnt sie wieder mit ihr. */
defineProps<{ stock: RemoteStock; pending: boolean; ends: boolean }>()
const emit = defineEmits<{ change: [enabled: boolean, options: Omit<RemoteSettings, 'enabled'>] }>()
const t = computed(() => remoteText(currentLanguage()))
</script>
<template>
  <p>{{ ends ? `${t.intro} ${t.ends}` : t.intro }}</p>
  <RemoteCertificate
    v-if="stock.certificate"
    :change="stock.certificate"
    :pending="pending"
    @accept="emit('change', true, { certificate: $event })"
  />
  <RemoteDevices :stock="stock" :pending="pending" :sharing="false" @change="emit('change', false, $event)" />
</template>
<style scoped>
p {
  margin-block: 8px;
}
</style>
