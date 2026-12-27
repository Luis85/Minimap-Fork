<script setup lang="ts">
/**
 * Der Knopf im Kopf der Abschnitte „Für alle Ordner“ und „Aus diesem Ordner“ (erweiterungen/11, 97): Vertrauen
 * erfragen, solange eine wartet, sonst zurücknehmen. Daneben steht vorher, dass beim Zurücknehmen das Fenster neu lädt
 * (erweiterungen/96), für alle Ordner jedes.
 */
import { useId } from 'vue'
import type { ExtensionPlace } from '../../../../shared/extension-api/discover'
import { useMessages } from '../../composables/use-i18n'

defineProps<{ untrusted: boolean; origin: ExtensionPlace }>()
const emit = defineEmits<{ trust: []; revokeTrust: [] }>()

const t = useMessages()
const hintId = useId()
</script>

<template>
  <button v-if="untrusted" type="button" class="button" aria-haspopup="dialog" @click="emit('trust')">
    {{ t.extensions.trust }}
  </button>
  <template v-else>
    <p :id="hintId" class="revoke-hint">
      {{ origin === 'user' ? t.extensions.revokeUserHint : t.extensions.revokeHint }}
    </p>
    <button type="button" class="button quiet" :aria-describedby="hintId" @click="emit('revokeTrust')">
      {{ t.extensions.revokeTrust }}
    </button>
  </template>
</template>

<style scoped>
.revoke-hint {
  flex: 1;
  margin: 0;
  color: var(--muted);
  text-align: right;
}
</style>
