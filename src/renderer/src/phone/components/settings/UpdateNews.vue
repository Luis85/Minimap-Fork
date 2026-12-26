<script setup lang="ts">
/** Zeilen zum letzten Update der App (remote-control/122): ob es scheiterte, was seitdem läuft und was ein neues anhält. */
import { shallowRef } from 'vue'
import type { RemoteUpdate } from '../../../../../shared/remote/update'
import { readUpdate } from '../../api/update'
import { useConnection } from '../../composables/use-connection'
import { useRemoteText } from '../../composables/use-remote-text'
import { useRepeat } from '../../composables/use-repeat'

const EVERY_MS = 30_000
const t = useRemoteText()
const { send, paired } = useConnection()
const news = shallowRef<RemoteUpdate>({})
useRepeat(
  () => paired.value,
  () => EVERY_MS,
  async () => {
    const answer = await readUpdate(send)
    if (!('reason' in answer)) news.value = answer
  }
)
</script>

<template>
  <template v-if="news.failed">
    <li><span>{{ t.update.last }}</span><b>{{ t.update.failed }}</b></li>
    <li><span>{{ t.update.running }}</span><b class="value">{{ news.failed.running.slice(0, 10) }}</b></li>
  </template>
  <li v-if="news.held"><span>{{ t.update.held }}</span><b class="value">{{ t.update.reason[news.held] }}</b></li>
</template>

<style scoped>
li {
  display: flex;
  justify-content: space-between;
  gap: 16px;
  padding: 12px 0;
}

b {
  font-weight: 600;
}

.value {
  overflow-wrap: anywhere;
  min-width: 0;
  color: var(--muted);
  text-align: right;
}
</style>
