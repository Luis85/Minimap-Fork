<script setup lang="ts">
/**
 * Der Zustand einer Einstellung, die Rechte trägt, als Wort (app-rahmen/119, E133): Ist ihr gespeicherter Wert unlesbar
 * oder ungültig, steht hier „Nicht lesbar“ und dazu, was darum gilt (`effect`, etwa „Server aus“). Sonst steht nichts da.
 * Steht im Platz des Bedienelements von `SettingsRow.vue`. Das Bedienelement daneben bleibt bedienbar: Der Nutzer setzt
 * den Wert neu. Die Zeilen dafür bringen app-rahmen/133 und 137 bis 140.
 */
import { computed } from 'vue'
import type { SettingReading } from '../../../../shared/setting-definitions/read'
import { useMessages } from '../../composables/use-i18n'
import StatusParts from '../ui/StatusParts.vue'

const props = defineProps<{ source: SettingReading['source']; effect: string }>()
const t = useMessages()
const parts = computed(() => [t.value.settingsPage.unreadable, props.effect])
</script>

<template>
  <span v-if="source === 'strictest'" class="state error" role="status"><StatusParts :parts="parts" /></span>
</template>
