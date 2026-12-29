<script setup lang="ts">
/**
 * Über dem Inhalt eines Reiters am Pull Request (remote-control/374): worauf er wartet, wie alt er ist oder warum er fehlt.
 * Die Zeile bleibt stehen, damit darunter nichts verrutscht.
 */
import { useConnection } from '../../composables/use-connection'
import { useRemoteText } from '../../composables/use-remote-text'
import AgeWord from '../ui/AgeWord.vue'
import RetryShort from '../ui/RetryShort.vue'
import WaitingLine from '../ui/WaitingLine.vue'

defineProps<{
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
</script>

<template>
  <div data-slot="part-state" class="flex min-h-11 items-center gap-x-2 text-sm text-muted">
    <!-- Grund und Alter untereinander: Neben dem Knopf ist auf schmalem Schirm nur Platz für eines. -->
    <template v-if="online && reason">
      <p class="m-0 min-w-0 flex-1 wrap-break-word" role="status">
        <span v-if="agoMs !== undefined" class="block">{{ t.waits.stand }}{{ ' ' }}<AgeWord :ms="agoMs" /></span
        >{{ reason }}
      </p>
      <RetryShort :disabled="!!waits" @click="$emit('retry')" />
    </template>
    <template v-else>
      <span v-if="agoMs !== undefined" class="flex-none">{{ t.waits.stand }}{{ ' ' }}<AgeWord :ms="agoMs" /></span>
      <!-- Ohne Verbindung sagt die Titelleiste, warum nichts kommt. -->
      <span v-if="!online">{{ absent ? t.notLoaded : '' }}</span>
      <WaitingLine v-else-if="waits" :key="waits.text" v-bind="waits" />
      <span v-else-if="agoMs === undefined && !absent">{{ t.waits.fresh }}</span>
    </template>
  </div>
</template>
