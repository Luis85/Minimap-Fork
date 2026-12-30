<script setup lang="ts">
/** Die Tickets eines Pull Requests mit ihrem Stand, der Anfang seiner Beschreibung und die Eckdaten. */
import type { RemotePull, RemotePullView } from '../../../../../shared/remote/pulls'
import { usePrMessages } from '../../../composables/use-pr-messages'
import { useRemoteText } from '../../composables/use-remote-text'
import ChatMessage from '../chat/ChatMessage.vue'
import ClippedText from './ClippedText.vue'
import PullFacts from './PullFacts.vue'

defineProps<{
  view: RemotePullView['view']
  project: string
  progress?: RemotePull['progress']
  ci?: RemotePull['ci']
  /** Sein Branch liegt auf dem Rechner in keinem Worktree. */
  noWorktree?: boolean
}>()
const t = useRemoteText()
const messages = usePrMessages()
</script>

<template>
  <section v-if="view.tickets.items.length" class="mt-5">
    <h2 class="m-0 mb-1 text-base font-semibold text-highlighted">{{ t.pulls.tickets }}</h2>
    <p v-if="progress" data-slot="progress" class="m-0 text-sm text-muted">{{ t.pulls.built(progress) }}</p>
    <ul class="m-0 list-none p-0">
      <li v-for="(ticket, index) in view.tickets.items" :key="index" class="py-2">
        <span class="block font-semibold wrap-anywhere">{{ ticket.name }}</span
        ><span class="text-sm text-muted">{{ ticket.state ?? t.pulls.ticketUnread }}</span>
      </li>
    </ul>
    <p v-if="view.tickets.total > view.tickets.items.length" class="m-0 text-sm text-muted">
      {{ t.pulls.first(view.tickets.items.length, view.tickets.total) }}
    </p>
  </section>
  <section v-if="view.description.trim()" class="mt-5">
    <h2 class="m-0 mb-1 text-base font-semibold text-highlighted">{{ messages.pullRequests.description }}</h2>
    <!-- Der Text der Plattform ist fremd: kleines Markdown ohne HTML, Verweise und Bilder inaktiv. Die Überschrift nennt ihn schon. -->
    <ClippedText>
      <ChatMessage
        class="mt-0! [&_.author]:hidden"
        :text="view.description"
        :author="messages.pullRequests.description"
      />
      <p v-if="view.descriptionCut" class="m-0 text-sm text-muted">{{ t.pulls.cut }}</p>
    </ClippedText>
  </section>
  <PullFacts :view="view" :project="project" :ci="ci" :no-worktree="noWorktree" />
</template>
