<script setup lang="ts">
/**
 * Das letzte Update der App (remote-control/122): ob es scheiterte, was seitdem läuft und was ein neues anhält. Steht ganz
 * unten: Kommt es dazu, verschiebt es nichts (remote-control/287).
 */
import { computed } from 'vue'
import { chatNoticeReasons } from '../../../../../shared/sessions/chat-notices'
import { readUpdate } from '../../api/update'
import { useConnection } from '../../composables/use-connection'
import { useKnown } from '../../composables/use-known'
import { useRemoteText } from '../../composables/use-remote-text'
import { useRepeat } from '../../composables/use-repeat'
import FactRow from '../ui/FactRow.vue'

const EVERY_MS = 30_000
const t = useRemoteText()
const { send, paired } = useConnection()
const known = useKnown()
useRepeat(
  () => paired.value,
  () => EVERY_MS,
  async () => {
    const answer = await readUpdate(send)
    if (!('reason' in answer)) known.update = answer
  }
)
/** Chats, an denen etwas fehlt (remote-control/375); die Namen stehen am Rechner. */
const chats = computed(() =>
  chatNoticeReasons.flatMap((reason) => {
    const count = known.update.chats?.[reason]
    return count ? [t.value.update.chat[reason](count)] : []
  })
)
</script>

<template>
  <dl
    v-if="known.update.failed || known.update.held || chats.length"
    class="mx-3 mt-5 mb-0 grid gap-3 rounded-xl border border-default bg-elevated px-4 py-3"
  >
    <template v-if="known.update.failed">
      <FactRow :name="t.update.last"><b class="font-semibold text-default">{{ t.update.failed }}</b></FactRow>
      <FactRow :name="t.update.running">{{ known.update.failed.running.slice(0, 10) }}</FactRow>
    </template>
    <FactRow v-if="known.update.held" :name="t.update.held">{{ t.update.reason[known.update.held] }}</FactRow>
    <FactRow v-if="chats.length" :name="t.update.chats"
      ><span v-for="line in chats" :key="line" class="block">{{ line }}</span></FactRow
    >
  </dl>
</template>
