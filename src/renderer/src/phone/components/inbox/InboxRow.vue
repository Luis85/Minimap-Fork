<script setup lang="ts">
/** Eine Unterhaltung als Zeile: worum es geht, die letzte Nachricht, was sie will, mit wem und wie lange sie ruht. */
import { Bot } from '@lucide/vue'
import { computed } from 'vue'
import type { RemoteInboxRow } from '../../../../../shared/remote/inbox'
import { useRemoteText } from '../../composables/use-remote-text'
import { needsYou } from '../../inbox/inbox-list'
import AgeWord from '../ui/AgeWord.vue'
import { chatLooks } from '../../state-looks'
import RowButton from '../ui/RowButton.vue'
import StateWord from '../ui/StateWord.vue'

const props = defineProps<{
  row: RemoteInboxRow
  /** Es stehen Unterhaltungen mehrerer Projekte da. */
  named: boolean
}>()
const t = useRemoteText()
const state = computed(() => {
  const { asks, running } = props.row
  if (asks && needsYou(props.row)) return { word: t.value.inbox.asks[asks], look: chatLooks['needs-you'] }
  return running ? { word: t.value.inbox.running, look: chatLooks.running } : undefined
})
</script>

<template>
  <RowButton :title="row.title" :icon="Bot" :row="row.id" class="aria-[current]:bg-elevated">
    <StateWord v-if="state" :look="state.look" :text="state.word" />
    <span v-if="row.agents.length" class="wrap-anywhere">{{ row.agents.join(', ') }}</span>
    <span v-if="named" class="wrap-anywhere">{{ row.project }}</span>
    <AgeWord :ms="row.quietMs" />
    <span v-if="row.excerpt && row.excerpt !== row.title" class="line-clamp-1 basis-full wrap-anywhere">{{
      row.excerpt
    }}</span>
  </RowButton>
</template>
