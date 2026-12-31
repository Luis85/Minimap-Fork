<script setup lang="ts">
/**
 * Die Übersicht eines Pull Requests in ihrer festen Folge (532): Details, Sessions, Fortschritt, Beschreibung, danach das
 * Ausführliche. Dazwischen schiebt sich nichts.
 */
import type { RemotePull, RemotePullView } from '../../../../../shared/remote/pulls'
import { usePrMessages } from '../../../composables/use-pr-messages'
import { useRemoteText } from '../../composables/use-remote-text'
import ChatMessage from '../chat/ChatMessage.vue'
import LoadingShape from '../ui/LoadingShape.vue'
import ClippedText from './ClippedText.vue'
import PullFacts from './PullFacts.vue'

defineProps<{
  pull: RemotePull
  view: RemotePullView['view'] | undefined
  noWorktree: boolean
  loading: boolean
}>()
const slots = defineSlots<{
  notes?(): unknown
  state?(): unknown
  sessions?(): unknown
  progress?(): unknown
  more?(): unknown
}>()
const t = useRemoteText()
const messages = usePrMessages()
</script>

<template>
  <PullFacts :pull="pull" :view="view" :no-worktree="noWorktree" :loading="loading">
    <template #notes><slot name="notes" /></template>
    <template #state><slot name="state" /></template>
  </PullFacts>
  <slot name="sessions" />
  <slot name="progress" />
  <LoadingShape v-if="!view && loading" form="text" class="mt-5" />
  <section v-else-if="view?.description.trim()" class="mt-5">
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
  <slot v-if="slots.more" name="more" />
</template>
