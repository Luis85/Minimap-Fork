<script setup lang="ts">
// Ruhige Zeile unter den Knöpfen des Eingabefelds: was für die ganze Session gilt, als Wort (G15). Heute die
// Erlaubnis „Für diese Session erlauben“; Ticket 08 ergänzt hier Tokens, „lokal“ und „Nur Chat“.
import { computed } from 'vue'
import type { NativeGrant } from '../../../../shared/sessions/native-grants'
import { useMessages } from '../../composables/use-i18n'

const props = defineProps<{ grants: readonly NativeGrant[] }>()
const messages = useMessages()
const words = computed(() => props.grants.map((grant) => messages.value.nativeDecision.granted[grant.kind]))
</script>

<template>
  <p v-if="words.length" class="session-words">
    <span v-for="word in words" :key="word">{{ word }}</span>
  </p>
</template>

<style scoped>
.session-words {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 2px 10px;
  margin: 4px 0 0;
  color: var(--muted);
  font-size: var(--text-s);
}
</style>
