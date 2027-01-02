<script setup lang="ts">
/** Die lesende Roadmap im Backlog, mit dem nächsten verknüpften Release und den Einzelheiten im Blatt (569). */
import { Map as MapIcon } from '@lucide/vue'
import { computed, nextTick, shallowRef, watch } from 'vue'
import { isReleaseVersion } from '../../../../../shared/releases/version'
import type { Roadmap } from '../../api/roadmap'
import { useRemoteText } from '../../composables/use-remote-text'
import GroupTitle from '../ui/GroupTitle.vue'
import ViewEmpty from '../ui/ViewEmpty.vue'
import RoadmapDetails from './RoadmapDetails.vue'
import RoadmapGroup from './RoadmapGroup.vue'
import RoadmapRow from './RoadmapRow.vue'

type Section = Roadmap['sections'][number]
type Undertaking = Section['undertakings'][number]
const props = defineProps<{ roadmap: Roadmap }>()
const t = useRemoteText()
const words = computed(() => t.value.pulls.roadmap)
const picked = shallowRef<{ item: Undertaking; horizon: Section['horizon'] | 'release'; trigger: HTMLElement }>()
const release = computed(() =>
  props.roadmap.sections
    .filter(({ horizon }) => horizon !== 'not')
    .flatMap(({ undertakings }) => undertakings)
    .find(
      ({ release, progress }) =>
        isReleaseVersion(release) &&
        (progress.basis === 'release' ||
          progress.basis === 'tickets-unavailable' ||
          (progress.basis === 'release-unavailable' && progress.reason !== 'cancelled'))
    )
)
const groups = computed(() =>
  props.roadmap.sections
    .map(({ horizon, undertakings }) => ({
      horizon,
      undertakings: undertakings.filter((item) => item !== release.value)
    }))
    .filter(({ undertakings }) => undertakings.length)
)
const empty = computed(() => !release.value && !groups.value.length)
const ticketsMissing = computed(() => props.roadmap.missingSources.includes('tickets'))
const showMissing = computed(() => ticketsMissing.value && release.value?.progress.basis !== 'tickets-unavailable')
const partialBoard = computed(() => ticketsMissing.value || props.roadmap.missingSources.includes('some-tickets'))
function stats({ progress }: Undertaking) {
  if (progress.basis !== 'release') return
  const review = progress.columns.reduce((sum, { role, count }) => sum + (role === 'review' ? count : 0), 0)
  const partial = progress.partly || progress.missing > 0 || partialBoard.value
  return { ...progress, review, partial }
}
function progressHint({ progress }: Undertaking): string | undefined {
  if (progress.basis === 'release-unavailable') return words.value.plan[progress.reason]
  if (progress.basis === 'tickets-unavailable') return words.value.ticketsUnavailable
  if (progress.basis === 'shipped') return words.value.shipped
  if (progress.basis === 'none') return words.value.noTickets
}
const nextStats = computed(() => release.value && stats(release.value))
const releaseHint = computed(() => release.value && progressHint(release.value))
const pickedProgress = computed(() => {
  const item = picked.value?.item
  if (!item) return undefined
  const labels = words.value
  const counted = item === release.value ? nextStats.value : stats(item)
  if (counted)
    return {
      title: labels.releaseProgress,
      text: `${labels.closed(counted.done, counted.total)} · ${labels.review(counted.review)}`,
      columns: counted.columns,
      partial: counted.partial
    }
  const { progress } = item
  if (progress.basis === 'references')
    return {
      title: labels.referencedTickets,
      text: labels.referenceCount(progress.total),
      columns: progress.columns,
      partial: partialBoard.value
    }
  return {
    title: item.release && progress.basis !== 'tickets-unavailable' ? labels.releaseProgress : labels.referencedTickets,
    text: progressHint(item)
  }
})
const facts = computed(() => {
  if (!picked.value) return []
  const { item } = picked.value
  const { why, doneWhen, waitsFor, decision, release } = item
  const labels = words.value
  const decisionNotes = { proposed: labels.proposed, unreadable: labels.decisionUnreadable }
  return [
    { title: labels.why, text: why },
    { title: labels.doneWhen, text: doneWhen },
    { title: labels.waitsFor, text: waitsFor },
    {
      title: labels.decision,
      text: decision.kind === 'decided' ? labels.decided(decision.on, decision.by) : decisionNotes[decision.kind]
    },
    { title: labels.release, text: release }
  ].filter(({ text }) => text)
})
function open(item: Undertaking, horizon: Section['horizon'] | 'release', trigger: HTMLElement): void {
  picked.value = { item, horizon, trigger }
}
function openRelease(trigger: HTMLElement): void {
  if (release.value) open(release.value, 'release', trigger)
}
async function close(): Promise<void> {
  const trigger = picked.value?.trigger
  picked.value = undefined
  await nextTick()
  trigger?.focus({ preventScroll: true })
}
watch(
  () => props.roadmap,
  () => {
    if (picked.value) void close()
  }
)
</script>

<template>
  <ViewEmpty v-if="empty" :icon="MapIcon" :title="words.empty" />
  <div v-else>
    <p v-if="showMissing" class="m-0 px-3 text-sm text-warning" role="status">{{ words.ticketsUnavailable }}</p>
    <section v-if="release" :aria-label="words.sections.release">
      <GroupTitle>{{ words.sections.release }}</GroupTitle>
      <RoadmapRow :item="release" :counts="nextStats" :hint="releaseHint" @open="openRelease" />
    </section>
    <RoadmapGroup
      v-for="group in groups"
      :key="group.horizon"
      :section="group"
      @open="(item, trigger) => open(item, group.horizon, trigger)"
    />
  </div>
  <RoadmapDetails
    v-if="picked"
    :title="picked.item.title || words.untitled"
    :note="words.sections[picked.horizon]"
    :facts="facts"
    :progress="pickedProgress"
    @close="close"
  />
</template>
