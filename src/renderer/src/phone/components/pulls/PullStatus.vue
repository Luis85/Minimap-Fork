<script setup lang="ts">
/**
 * Der Status eines Pull Requests als Zeichen in seiner Farbe, wie auf GitHub (remote-control/279). Jeder hat eine eigene
 * Form, und Vorleser hören das Wort. Zeichen und Farben stehen nur hier.
 */
import {
  CircleQuestionMark,
  GitMerge,
  GitPullRequest,
  GitPullRequestClosed,
  GitPullRequestDraft,
  Monitor
} from '@lucide/vue'
import { computed, type Component } from 'vue'
import { usePrMessages } from '../../../composables/use-pr-messages'
import type { PullStatus } from '../../pulls/pull-words'

const props = defineProps<{ status: PullStatus }>()
const messages = usePrMessages()
const marks: Record<PullStatus, { icon: Component; color: string }> = {
  open: { icon: GitPullRequest, color: 'text-success' },
  draft: { icon: GitPullRequestDraft, color: 'text-muted' },
  unpublished: { icon: Monitor, color: 'text-muted' },
  merged: { icon: GitMerge, color: 'text-(--stage-violet)' },
  closed: { icon: GitPullRequestClosed, color: 'text-error' },
  unknown: { icon: CircleQuestionMark, color: 'text-muted' }
}
const mark = computed(() => marks[props.status])
</script>

<template>
  <component
    :is="mark.icon"
    data-slot="pull-status"
    class="size-5 flex-none"
    :class="mark.color"
    role="img"
    :aria-hidden="false"
    :aria-label="messages.pullRequests[status]"
  />
</template>
