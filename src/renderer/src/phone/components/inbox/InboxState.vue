<script setup lang="ts">
/** Der Zustand einer Unterhaltung. Offene Anfragen gehen der laufenden Arbeit vor. */
import { computed } from 'vue'
import type { RemoteInboxRow } from '../../../../../shared/remote/inbox'
import { useRemoteText } from '../../composables/use-remote-text'
import { needsYou } from '../../inbox/inbox-list'
import { chatLooks } from '../../state-looks'
import StateWord from '../ui/StateWord.vue'

const props = defineProps<{ row: RemoteInboxRow; mark?: boolean }>()
const t = useRemoteText()
const state = computed(() => {
  const { asks, running } = props.row
  if (asks && needsYou(props.row)) return { word: t.value.inbox.asks[asks], look: chatLooks['needs-you'] }
  return running && !props.row.archived ? { word: t.value.inbox.running, look: chatLooks.running } : undefined
})
</script>
<template>
  <StateWord v-if="state" :look="state.look" :text="state.word" :mark="!!mark" />
  <slot v-else />
</template>
