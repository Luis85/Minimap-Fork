<script setup lang="ts">
/** Der Inhalt eines Reiters am Pull Request. Was von der Plattform kommt, lädt für sich oder nennt, warum es fehlt. */
import { computed } from 'vue'
import type { RemotePull, RemotePullView } from '../../../../../shared/remote/pulls'
import { usePrApart } from '../../../composables/use-pr-apart'
import { useRemoteText } from '../../composables/use-remote-text'
import { missingParts } from '../../pulls/pull-words'
import type { PullTab } from '../../route'
import LoadingState from '../ui/LoadingState.vue'
import PartState from './PartState.vue'
import PullChanges from './PullChanges.vue'
import PullChecks from './PullChecks.vue'
import PullDiscussion from './PullDiscussion.vue'
import PullOverview from './PullOverview.vue'

const props = defineProps<{
  tab: PullTab
  answer: RemotePullView
  row: RemotePull
  noWorktree: boolean
  loading: boolean
  /** Ob sich zu roten Prüfungen ein Auftrag vorschlagen lässt; fehlt, wo ihn niemand bekäme. */
  fix: 'ready' | 'waits' | undefined
}>()
defineEmits<{ retry: []; fix: [] }>()
const t = useRemoteText()
const view = computed(() => props.answer.view)
const absent = computed(() => missingParts(view.value).some((part) => part === props.tab))
const reason = computed(() => {
  const { problem } = view.value
  const old = props.tab !== 'changes' && props.answer.agoMs !== undefined
  return problem && (absent.value || old) ? t.value.pulls.problem[problem] : undefined
})
/** Was unter dem Grund steht: der Reiter, solange nichts sagt, warum er fehlt, oder dass er noch lädt. */
const shown = computed(() => {
  if (!absent.value) return props.tab
  if (reason.value) return undefined
  return props.loading ? 'loading' : props.tab
})
/**
 * Prüfungen und Diskussion gibt es nur bei der Plattform; dort weicht nichts ab. Ältere Fassungen nennen sie nicht: Dann
 * ist es GitHub, wie bei der Nummer.
 */
const apart = usePrApart(() =>
  props.tab === 'overview' || props.tab === 'changes'
    ? { platform: props.row.platform ?? 'github', apart: view.value.apart }
    : undefined
)
</script>

<template>
  <p v-if="apart" data-slot="apart" class="mt-3 mb-0 text-sm wrap-anywhere text-muted" role="status">{{ apart }}</p>
  <PullOverview
    v-if="tab === 'overview'"
    :view="view"
    :project="row.project"
    :progress="row.progress"
    :ci="row.ci"
    :no-worktree="noWorktree"
  />
  <template v-else>
    <PartState v-if="reason" :reason="reason" :loading="loading" @retry="$emit('retry')" />
    <LoadingState v-if="shown === 'loading'" />
    <PullChanges v-else-if="shown === 'changes'" :files="view.files" />
    <PullChecks v-else-if="shown === 'checks'" :checks="view.checks" :fix="fix" @fix="$emit('fix')" />
    <PullDiscussion v-else-if="shown" :comments="view.comments" />
  </template>
</template>
