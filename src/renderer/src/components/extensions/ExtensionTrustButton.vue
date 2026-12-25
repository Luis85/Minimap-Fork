<script setup lang="ts">
/**
 * Der Knopf im Kopf des Abschnitts „Aus diesem Ordner“ (erweiterungen/11): Vertrauen erfragen, solange eine wartet,
 * sonst zurücknehmen. Daneben steht vorher, dass das Fenster beim Zurücknehmen neu lädt (erweiterungen/96).
 */
import { useId } from 'vue'
import { useMessages } from '../../composables/use-i18n'

defineProps<{ untrusted: boolean }>()
const emit = defineEmits<{ trust: []; revokeTrust: [] }>()

const t = useMessages()
const hintId = useId()
</script>

<template>
  <button v-if="untrusted" type="button" class="button" aria-haspopup="dialog" @click="emit('trust')">
    {{ t.extensions.trust }}
  </button>
  <template v-else>
    <p :id="hintId" class="revoke-hint">{{ t.extensions.revokeHint }}</p>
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
