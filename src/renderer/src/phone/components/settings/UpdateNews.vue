<script setup lang="ts">
/** Zeilen zum letzten Update der App (remote-control/122): ob es scheiterte, was seitdem läuft und was ein neues anhält. */
import { shallowRef } from 'vue'
import type { RemoteUpdate } from '../../../../../shared/remote/update'
import { readUpdate } from '../../api/update'
import { useConnection } from '../../composables/use-connection'
import { useRemoteText } from '../../composables/use-remote-text'
import { useRepeat } from '../../composables/use-repeat'
import FactRow from '../ui/FactRow.vue'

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
    <FactRow :name="t.update.last"><b class="font-semibold text-default">{{ t.update.failed }}</b></FactRow>
    <FactRow :name="t.update.running">{{ news.failed.running.slice(0, 10) }}</FactRow>
  </template>
  <FactRow v-if="news.held" :name="t.update.held">{{ t.update.reason[news.held] }}</FactRow>
</template>
