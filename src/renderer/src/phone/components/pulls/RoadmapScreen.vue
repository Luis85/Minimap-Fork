<script setup lang="ts">
/** Dieselbe Wahl wie über der Arbeitsliste. Auf der Roadmap liest „Neu laden“ nur das gewählte Projekt. */
import { computed, ref, shallowRef, watch } from 'vue'
import { ROADMAP_ENTRY } from '../../../../../shared/roadmap/parser'
import LoadingNotice from '../../../components/ui/LoadingNotice.vue'
import { fetchRoadmap } from '../../api/roadmap'
import { useConnection } from '../../composables/use-connection'
import { usePhone } from '../../composables/use-phone'
import { useRemoteText } from '../../composables/use-remote-text'
import PullFilters from './PullFilters.vue'
import PullsTop from './PullsTop.vue'
import RoadmapView from './RoadmapView.vue'
import ScreenContent from '../frame/ScreenContent.vue'
import ScreenView from '../frame/ScreenView.vue'

const { send, paired } = useConnection()
const { backlog, project, projects } = usePhone()
const filter = computed({ get: () => backlog.filter.value, set: backlog.choose })
const t = useRemoteText()
const words = computed(() => t.value.pulls.roadmap)
const projectId = computed(() => (paired.value ? projects.chosenId.value : undefined))
const chosen = computed(() => projectId.value && project.value)
const roadmap = shallowRef<Awaited<ReturnType<typeof fetchRoadmap>>>()
const loading = ref(false)
const reload = ref(0)
const header = computed(() => ({
  loading: loading.value || (!!project.value && !projects.known.value && !projects.failed.value),
  canReload: !!projectId.value
}))
const problems = computed(() => ({
  'roadmap-missing': words.value.missing,
  'roadmap-unreadable': words.value.unreadable,
  offline: t.value.offline,
  gone: words.value.chooseProject,
  failed: words.value.unreadable
}))
/** Beim Wechsel die alte Anzeige verwerfen, bei manuellem Neuladen bis zur Antwort stehen lassen. */
watch(
  [projectId, reload],
  async ([id], [before], cleanup) => {
    if (id !== before) roadmap.value = undefined
    loading.value = !!id
    if (!id) return
    const request = new AbortController()
    cleanup(() => request.abort())
    const answer = await fetchRoadmap(send, id, request.signal)
    if (request.signal.aborted) return
    roadmap.value = answer
    loading.value = false
  },
  { immediate: true, flush: 'sync' }
)
</script>

<template>
  <ScreenView>
    <template #header>
      <PullsTop :chosen="chosen" :elsewhere="0" folded="none" :roadmap="header" @reload="reload++" />
      <PullFilters v-model:filter="filter" :rows="[]" :waiting="0" />
    </template>
    <ScreenContent :steady="roadmap">
      <LoadingNotice v-if="!roadmap && header.loading" class="my-4" :label="words.loading" />
      <p v-else-if="!projectId" class="mt-4 text-muted" role="status">{{ words.chooseProject }}</p>
      <p
        v-else-if="roadmap && 'reason' in roadmap"
        class="mt-4 text-muted"
        :role="roadmap.reason === 'roadmap-missing' ? 'status' : 'alert'"
      >
        {{ problems[roadmap.reason] }}
        <code
          v-if="roadmap.reason === 'roadmap-missing' || roadmap.reason === 'roadmap-unreadable'"
          class="mt-1 block text-sm wrap-anywhere"
          >{{ ROADMAP_ENTRY }}</code
        >
      </p>
      <RoadmapView v-else-if="roadmap" :roadmap="roadmap" />
    </ScreenContent>
  </ScreenView>
</template>
