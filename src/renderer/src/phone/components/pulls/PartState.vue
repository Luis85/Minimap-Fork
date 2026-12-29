<script setup lang="ts">
/**
 * Über dem Inhalt eines Reiters am Pull Request (remote-control/374): worauf er wartet, wie alt er ist oder warum er fehlt.
 * Die Zeile bleibt stehen, damit darunter nichts verrutscht.
 */
import { computed, onScopeDispose, ref, watch } from 'vue'
import { useConnection } from '../../composables/use-connection'
import { useRemoteText } from '../../composables/use-remote-text'
import RetryShort from '../ui/RetryShort.vue'
import WaitingLine from '../ui/WaitingLine.vue'
import PartAge from './PartAge.vue'

/** So lange steht „Aktualisiert“ da; danach stimmte es nicht mehr. */
const NEW_MS = 60_000

const props = defineProps<{
  /** So alt ist, was dasteht; fehlt, wenn es gerade gelesen ist oder nichts dasteht. */
  agoMs: number | undefined
  /** Es steht noch nichts da. */
  absent: boolean
  /** Warum es fehlt oder alt ist. */
  reason: string | undefined
  /** Worauf er wartet, und was er nach einigen Sekunden sagt; fehlt, wenn nichts unterwegs ist. */
  waits: { text: string; late: string } | undefined
}>()
defineEmits<{ retry: [] }>()
const { online } = useConnection()
const t = useRemoteText()
/** Gerade gelesen: Es steht da, ohne Alter, und nichts ist unterwegs. */
const justRead = computed(() => props.agoMs === undefined && !props.absent && !props.waits && !props.reason)
const isNew = ref(false)
let timer: ReturnType<typeof setTimeout> | undefined
watch(
  justRead,
  (now) => {
    clearTimeout(timer)
    isNew.value = now
    if (now) timer = setTimeout(() => (isNew.value = false), NEW_MS)
  },
  { immediate: true }
)
onScopeDispose(() => clearTimeout(timer))
</script>

<template>
  <div data-slot="part-state" class="flex min-h-11 items-center gap-x-2 text-sm text-muted">
    <!-- Grund und Alter untereinander: Neben dem Knopf ist auf schmalem Schirm nur Platz für eines. -->
    <template v-if="online && reason">
      <p class="m-0 min-w-0 flex-1 wrap-break-word" role="status"><PartAge :ms="agoMs" class="block" />{{ reason }}</p>
      <RetryShort :disabled="!!waits" @click="$emit('retry')" />
    </template>
    <template v-else>
      <PartAge :ms="agoMs" class="flex-none" />
      <!-- Ohne Verbindung sagt die Titelleiste, warum nichts kommt. -->
      <span v-if="!online">{{ absent ? t.notLoaded : '' }}</span>
      <WaitingLine v-else-if="waits" :key="waits.text" v-bind="waits" />
      <span v-else-if="isNew">{{ t.waits.fresh }}</span>
    </template>
  </div>
</template>
