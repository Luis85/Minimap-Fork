<script setup lang="ts">
/** Der Inhalt eines Reiters am Pull Request. Was von der Plattform kommt, lädt für sich oder nennt, warum es fehlt. */
import { computed } from 'vue'
import type { RemotePull, RemotePullView } from '../../../../../shared/remote/pulls'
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
  // Ein anderer Commit bei der Plattform betrifft die Änderungen auch dann, wenn sie dastehen.
  const other = props.tab === 'changes' && problem === 'differs'
  return problem && (absent.value || old || other) ? t.value.pulls.problem[problem] : undefined
})
</script>

<template>
  <PullOverview
    v-if="tab === 'overview'"
    :view="view"
    :project="row.project"
    :progress="row.progress"
    :no-worktree="noWorktree"
  />
  <template v-else>
    <PartState v-if="reason" :reason="reason" :loading="loading" @retry="$emit('retry')" />
    <LoadingState v-if="absent && loading && !reason" />
    <template v-else-if="!absent || !reason">
      <PullChanges v-if="tab === 'changes'" :files="view.files" />
      <PullChecks v-else-if="tab === 'checks'" :checks="view.checks" :fix="fix" @fix="$emit('fix')" />
      <PullDiscussion v-else :comments="view.comments" />
    </template>
  </template>
</template>
