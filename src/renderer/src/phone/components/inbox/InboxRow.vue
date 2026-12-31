<script setup lang="ts">
/** Eine Unterhaltung als Zeile: worum es geht, die letzte Nachricht, was sie will, mit wem und wie lange sie ruht. */
import { Bot } from '@lucide/vue'
import type { RemoteInboxRow } from '../../../../../shared/remote/inbox'
import AgeWord from '../ui/AgeWord.vue'
import RowButton from '../ui/RowButton.vue'
import InboxState from './InboxState.vue'
defineProps<{ row: RemoteInboxRow }>()
</script>

<template>
  <RowButton :title="row.title" :icon="Bot" :row="row.id" class="aria-[current]:bg-elevated">
    <InboxState :row="row" />
    <span v-if="row.agents.length" class="wrap-anywhere">{{ row.agents.join(', ') }}</span>
    <AgeWord :ms="row.quietMs" />
    <span v-if="row.excerpt && row.excerpt !== row.title" class="line-clamp-1 basis-full wrap-anywhere">{{
      row.excerpt
    }}</span>
  </RowButton>
</template>
