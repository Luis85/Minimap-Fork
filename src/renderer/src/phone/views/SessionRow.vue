<script setup lang="ts">
/** Eine Session in der Liste: Titel, worauf sie wartet, Projekt, Ort und wie lange sie ruht. */
import { computed } from 'vue'
import { Lock } from '@lucide/vue'
import type { RemoteRow } from '../../../../shared/remote'
import NativeProviderMark from '../../components/sessions/NativeProviderMark.vue'
import { waitingWord } from '../../sessions/status'
import { formatWait } from '../../util/format'
import { useRemoteText } from '../composables/use-remote-text'
import { isReadOnly, providerOf } from '../session-groups'

const props = defineProps<{ row: RemoteRow; selected: boolean }>()
defineEmits<{ open: [] }>()
const t = useRemoteText()
const locked = computed(() => isReadOnly(props.row))
const waiting = computed(() => {
  const word = waitingWord(props.row)
  return word && word.charAt(0).toUpperCase() + word.slice(1)
})
/** Die Dauer kommt vom Rechner, gezählt wird ab jetzt: So stört eine falsch gehende Uhr des Handys nicht. */
const age = computed(() => {
  const now = Date.now()
  return props.row.quietMs === undefined ? undefined : formatWait(now - props.row.quietMs, now)
})
</script>

<template>
  <button type="button" class="row-button" :aria-current="selected || undefined" @click="$emit('open')">
    <span class="row-title">{{ row.title }}</span>
    <span v-if="waiting" class="waiting">{{ waiting }}</span>
    <span class="row-meta">
      <span class="word"><NativeProviderMark :provider="providerOf(row)" />{{ row.project }}</span>
      <span v-if="row.place || locked" class="word"
        ><Lock v-if="locked" :size="13" role="img" :aria-label="t.readOnly" />{{
          row.place && t.place[row.place]
        }}</span
      >
      <span v-if="age" class="age">{{ age }}</span>
    </span>
  </button>
</template>

<style scoped>
.waiting {
  display: block;
  margin-top: 2px;
  font-size: var(--text-m);
}

.age {
  margin-left: auto;
}
</style>
