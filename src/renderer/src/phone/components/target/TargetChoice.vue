<script setup lang="ts">
/** Im Eingabefeld außerhalb eines Chats: was die Nachricht hier beginnt, und der Weg zu einer laufenden Session (remote-control/269). */
import { ref } from 'vue'
import { ChevronDown, MessageCircle } from '@lucide/vue'
import { usePhone } from '../../composables/use-phone'
import { useRemoteText } from '../../composables/use-remote-text'
import TargetSheet from './TargetSheet.vue'

defineProps<{ shown: string }>()
const t = useRemoteText()
const { resting } = usePhone().target
const choosing = ref(false)
</script>

<template>
  <button
    v-if="!resting"
    type="button"
    data-slot="target-choice"
    class="inline-flex h-11 min-w-11 cursor-pointer items-center gap-1.5 rounded-lg px-1.5 text-sm text-(--composer-label)"
    aria-haspopup="dialog"
    @click="choosing = true"
  >
    <MessageCircle class="size-4 flex-none" aria-hidden="true" />
    <span class="sr-only">{{ t.target.choose }}</span>
    <span class="truncate">{{ shown }}</span>
    <ChevronDown class="size-4 flex-none" aria-hidden="true" />
  </button>
  <TargetSheet v-if="choosing" @close="choosing = false" />
</template>
