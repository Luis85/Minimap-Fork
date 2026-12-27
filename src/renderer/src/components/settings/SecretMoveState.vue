<script setup lang="ts">
/**
 * Was aus dem Umzug eines Geheimnisses in den Schlüsselbund wurde, als Wort (app-rahmen/123, A28): Liegt der Wert noch im
 * Klartext, steht hier das und warum. Nach einem gelungenen Umzug steht nichts da. Steht im Platz des Bedienelements von
 * `SettingsRow.vue`; die Zeilen dafür bringen app-rahmen/133 und 138.
 */
import { computed } from 'vue'
import type { SecretMoveResult } from '../../../../shared/setting-definitions/secret'
import { useMessages } from '../../composables/use-i18n'
import StatusParts from '../ui/StatusParts.vue'

const props = defineProps<{ result: SecretMoveResult }>()
const t = useMessages()
const parts = computed(() => {
  const { result } = props
  if ('moved' in result) return []
  const words = t.value.settingsPage.secretMove
  return [words.plain, words[result.reason]]
})
</script>

<template>
  <span v-if="parts.length > 0" class="state error" role="status"><StatusParts :parts="parts" /></span>
</template>
