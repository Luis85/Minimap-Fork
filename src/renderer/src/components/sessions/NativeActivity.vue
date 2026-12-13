<script setup lang="ts">
import { computed } from 'vue'
import type { NativeEvent } from '../../../../shared/sessions/native-session'
import { targets } from '../../../../shared/provider-settings'
import { useMessages } from '../../composables/use-i18n'
const props = defineProps<{
  event: NativeEvent
  provider?: string | undefined
  hadFailure?: boolean
  retryable?: boolean
}>()
const emit = defineEmits<{ review: [sequence: number, trigger: HTMLElement]; restore: [source: EventTarget | null] }>()
const canRetry = computed(
  () => props.retryable && (props.event.kind === 'failed' || (props.event.kind === 'completed' && props.hadFailure))
)
function open(event: MouseEvent) {
  if (event.currentTarget instanceof HTMLElement) emit('review', props.event.sequence, event.currentTarget)
}
const messages = useMessages()
const t = computed(() => messages.value.nativeChat)
const decision = { approve: 'accepted', deny: 'rejected', reply: 'answered', unknown: 'resolved' } as const
const tool = computed(() => (props.event.kind === 'tool' ? props.event.tool : undefined))
const failed = computed(() => tool.value?.status === 'failed' || !!tool.value?.exitCode)
const reviewable = computed(() => tool.value?.action === 'file' && !!tool.value.target)
const origin = computed(() => {
  const labels = t.value
  const sources = {
    proposal: labels.proposal,
    observed: labels.observed,
    provider: labels.review.patch,
    unknown: labels.activity.unknown
  }
  return sources[tool.value?.provenance ?? 'unknown']
})
const summary = computed(() => {
  const item = tool.value
  if (!item) return ''
  const label = item.action === 'file' ? origin.value : undefined
  const exit = item.exitCode === undefined ? undefined : t.value.exit + ' ' + item.exitCode
  return [t.value.tool[item.action], item.target, label, t.value.activity[item.status], exit]
    .filter(Boolean)
    .join(' · ')
})
const facts = computed(() => {
  const item = tool.value
  if (!item) return []
  const labels = t.value
  const lines: string[] = []
  if (item.cwd) lines.push(item.cwd)
  if (item.change) lines.push(labels.review[item.change])
  if (item.action === 'command' && item.exitCode === undefined) lines.push(labels.review.unconfirmed)
  if (item.output?.truncated) lines.push(labels.truncated)
  return lines
})
const patchDetails = computed(() => {
  const item = tool.value
  if (!item?.diff) return []
  const labels = t.value.review
  const lines = item.action === 'file' ? [] : [origin.value]
  lines.push(labels.providerBase + ' · ' + (item.diff.base ?? t.value.activity.unknown))
  if (item.diff.coverage === 'partial') lines.push(labels.partial)
  if (item.diff.coverage === 'unknown') lines.push(labels.unknownCoverage)
  return lines
})
const notice = computed(() => {
  const event = props.event
  if (event.kind === 'requested') return event.request.subject
  if (event.kind === 'resolved') return messages.value.nativeOptions[decision[event.decision]]
  if (event.kind === 'unknown-message') return t.value.unknown
  if (event.kind === 'connection-lost') return t.value.lost
  if (event.kind === 'failed' && event.reason === 'expired') {
    return props.provider === targets.claudeChat.instanceId
      ? t.value.claudeExpired
      : messages.value.sessionDialogs.newSession.native.expired
  }
  if (event.kind === 'completed' && props.hadFailure) return t.value.completedWithErrors
  return resultNotice(event.kind)
})
function resultNotice(kind: NativeEvent['kind']) {
  const { completed, interrupted, failed, closed } = t.value
  const labels: Partial<Record<NativeEvent['kind'], string>> = { completed, interrupted, failed, closed }
  return labels[kind] ?? ''
}
</script>
<template>
  <details v-if="tool">
    <summary data-find-text :class="{ failed }">{{ summary }}</summary>
    <p v-for="(fact, index) in facts" :key="index" data-find-text>{{ fact }}</p>
    <button v-if="reviewable" class="button" type="button" @click="open">
      {{ t.review.title }}
    </button>
    <pre v-if="tool.output" data-find-text>{{ tool.output.text }}</pre>

    <p v-for="detail in patchDetails" :key="detail">{{ detail }}</p>
    <pre v-if="tool.diff" data-find-text>{{ tool.diff.text }}</pre>
  </details>
  <p v-else-if="notice" role="status" data-find-text>{{ notice }}</p>
  <button
    v-if="canRetry"
    class="button retry-task"
    type="button"
    :title="t.retryHint"
    @click="emit('restore', $event.currentTarget)"
  >
    {{ t.retryPrompt }}
  </button>
</template>
<style scoped>
details,
p {
  margin: 0;
  overflow-wrap: anywhere;
  color: var(--muted);
  font-size: var(--text-m);
  line-height: 1.6;
}
summary {
  cursor: pointer;
}
.retry-task {
  align-self: flex-start;
  font-size: var(--text-m);
  min-height: 28px;
  padding: 3px 8px;
}
summary.failed {
  color: var(--red);
}
summary:hover {
  color: var(--text);
}
pre {
  user-select: text;
  overflow: auto;
  max-height: 14rem;
  padding: 10px 12px;
  background: var(--inset);
  border-radius: var(--radius-m);
  font-family: var(--mono);
  color: var(--text);
}
</style>
