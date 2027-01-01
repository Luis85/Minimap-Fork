<script setup lang="ts">
/** Was im Backlog statt der Pull Requests dasteht, und der Schritt, der hilft. */
import UButton from '@nuxt/ui/components/Button.vue'
import { GitPullRequest } from '@lucide/vue'
import { usePrMessages } from '../../../composables/use-pr-messages'
import { useRemoteText } from '../../composables/use-remote-text'
import LoadingState from '../ui/LoadingState.vue'
import NoProject from '../ui/NoProject.vue'
import ViewEmpty from '../ui/ViewEmpty.vue'

defineProps<{
  /** Kein Projekt ist da, der Filter lässt nichts übrig, es gibt keine, die Liste ließ sich nicht lesen oder ist unterwegs. */
  why: 'closed' | 'filtered' | 'none' | 'unread' | 'loading'
}>()
defineEmits<{ clear: []; retry: [] }>()
const t = useRemoteText()
const messages = usePrMessages()
</script>

<template>
  <NoProject v-if="why === 'closed'" />
  <ViewEmpty v-else-if="why === 'filtered'" :icon="GitPullRequest" :title="messages.pullRequests.noResults">
    <UButton color="neutral" variant="outline" @click="$emit('clear')">{{ t.pulls.filter.clear }}</UButton>
  </ViewEmpty>
  <ViewEmpty v-else-if="why === 'none'" :icon="GitPullRequest" :title="t.pulls.empty" />
  <ViewEmpty v-else-if="why === 'unread'" role="alert" :icon="GitPullRequest" :title="t.pulls.unread">
    <UButton color="neutral" variant="outline" @click="$emit('retry')">{{ t.retry }}</UButton>
  </ViewEmpty>
  <LoadingState v-else :text="t.waits.work" form="rows" />
</template>
