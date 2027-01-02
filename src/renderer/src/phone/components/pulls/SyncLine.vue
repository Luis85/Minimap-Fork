<script setup lang="ts">
/**
 * Über dem Backlog, immer an derselben Stelle (remote-control/374): wie alt der Abgleich ist, worauf die Liste gerade
 * wartet oder woran er hängt. Kein GitHub ist kein Fehler.
 */
import { computed } from 'vue'
import type { RemotePullList } from '../../../../../shared/remote/pulls'
import { useConnection } from '../../composables/use-connection'
import { usePhone } from '../../composables/use-phone'
import { useRemoteText } from '../../composables/use-remote-text'
import { syncAge } from '../../pulls/pull-list'
import AgeWord from '../ui/AgeWord.vue'
import RetryShort from '../ui/RetryShort.vue'
import WaitingLine from '../ui/WaitingLine.vue'

/** Jünger als das braucht der Stand keinen Hinweis, dass ein neuer kommt: Er wäre nur ein Flackern. */
const YOUNG_MS = 60_000

const props = defineProps<{ projects: RemotePullList['projects'] }>()
const { failed, fresh, syncing, refresh } = usePhone().backlog
const { online } = useConnection()
const t = useRemoteText()
/** Bei mehreren Projekten der älteste. */
const age = computed(() => {
  const ages = props.projects.map(syncAge).filter((ms) => ms !== undefined)
  return ages.length ? Math.max(...ages) : undefined
})
const waits = computed(() => {
  const { sync, syncLate, newerHere, late } = t.value.waits
  // Ohne Verbindung sagt es schon die Titelleiste.
  if (!online.value) return undefined
  if (syncing.value) return { text: sync, late: syncLate }
  const young = age.value !== undefined && age.value < YOUNG_MS
  return fresh.value || failed.value || young ? undefined : { text: newerHere, late }
})
/** Die Liste ist die gemerkte, und eine neue kam nicht. */
const unread = computed(() => online.value && failed.value && !fresh.value)
const problems = computed(() => {
  const { pulls } = t.value
  const words = props.projects.flatMap(({ problem, fetchFailed }) => [
    ...(fetchFailed ? [pulls.fetchFailed] : []),
    ...(problem && problem !== 'unsupported' ? [pulls.problem[problem]] : [])
  ])
  if (!words.length && props.projects.length && age.value === undefined)
    words.push(props.projects.some(({ problem }) => problem === 'unsupported') ? pulls.noServer : pulls.neverSynced)
  return [...new Set(words)]
})
</script>

<template>
  <div data-slot="sync" class="flex min-h-11 items-center gap-x-2 px-1 text-sm text-muted">
    <span v-if="age !== undefined" data-slot="sync-age" class="flex-none"
      >{{ waits || unread ? t.waits.stand : t.pulls.synced }}{{ ' ' }}<AgeWord :ms="age"
    /></span>
    <WaitingLine v-if="waits" :key="waits.text" v-bind="waits" />
    <template v-else-if="unread">
      <span class="min-w-0 flex-1" role="alert">{{ t.notLoaded }}</span>
      <RetryShort @click="refresh" />
    </template>
    <span v-else-if="problems.length" data-slot="sync-problems" class="flex min-w-0 flex-1 flex-wrap gap-x-2">
      <span v-for="word in problems" :key="word">{{ word }}</span>
    </span>
  </div>
</template>
