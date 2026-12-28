<script setup lang="ts">
/** Im Eingabefeld außerhalb eines Chats: der Weg zu einer laufenden Session (remote-control/269). Was die Nachricht hier beginnt, sagt das leere Feld. */
import { ref } from 'vue'
import { MessageCircle } from '@lucide/vue'
import { usePhone } from '../../composables/use-phone'
import { useRemoteText } from '../../composables/use-remote-text'
import TargetSheet from './TargetSheet.vue'

const t = useRemoteText()
const { resting } = usePhone().target
const choosing = ref(false)
</script>

<template>
  <button
    v-if="!resting"
    type="button"
    data-slot="target-choice"
    class="choice"
    :aria-label="t.target.choose"
    aria-haspopup="dialog"
    @click="choosing = true"
  >
    <MessageCircle aria-hidden="true" />
  </button>
  <TargetSheet v-if="choosing" @close="choosing = false" />
</template>
