<script setup lang="ts">
/** Wie alt der Abgleich ist, bei mehreren Projekten der älteste. Der Knopf gleicht sofort ab, erst mit Git, dann mit der Plattform. */
import UButton from '@nuxt/ui/components/Button.vue'
import { RefreshCw } from '@lucide/vue'
import { computed } from 'vue'
import type { RemotePullList } from '../../../../../shared/remote/pulls'
import { usePrMessages } from '../../../composables/use-pr-messages'
import { useConnection } from '../../composables/use-connection'
import { syncAge } from '../../pulls/pull-list'
import AgeWord from '../ui/AgeWord.vue'

const props = defineProps<{ projects: RemotePullList['projects']; syncing: boolean }>()
defineEmits<{ sync: [] }>()
const { online } = useConnection()
const messages = usePrMessages()
const age = computed(() => {
  const ages = props.projects.map(syncAge).filter((ms) => ms !== undefined)
  return ages.length ? Math.max(...ages) : undefined
})
</script>

<template>
  <div class="-mx-1 flex min-h-11 items-center justify-between gap-2 px-2 text-sm text-muted">
    <span v-if="age !== undefined" data-slot="sync" class="truncate"
      >{{ messages.pullRequests.synced }}{{ ' ' }}<AgeWord :ms="age"
    /></span>
    <UButton
      class="ml-auto flex-none"
      :icon="RefreshCw"
      color="neutral"
      variant="ghost"
      square
      :ui="{ leadingIcon: syncing ? 'motion-safe:animate-spin' : '' }"
      :aria-label="messages.pullRequests.sync(undefined)"
      :aria-busy="syncing"
      :disabled="syncing || !online"
      @click="$emit('sync')"
    />
  </div>
</template>
