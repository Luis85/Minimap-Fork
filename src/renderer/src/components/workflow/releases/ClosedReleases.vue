<script setup lang="ts">
/** „Abgeschlossen“: veröffentlichte und abgesagte Releases als Liste; die Version öffnet die Seite. */
import { computed } from 'vue'
import { releaseProgress } from '../../../../../shared/releases/scope'
import { useMessages } from '../../../composables/use-i18n'
import { formatDay } from '../../../costs/format'
import { useWorkflowNavigationStore } from '../../../stores/workflow-navigation'
import { emptyWord, scopeCards, type ReleaseSource, type ShownRelease } from '../../../workflow/releases-view'
import ReleaseProblems from './ReleaseProblems.vue'
import ReleaseProgress from './ReleaseProgress.vue'

const props = defineProps<{ releases: readonly ShownRelease[]; source: ReleaseSource }>()

const navigation = useWorkflowNavigationStore()
const t = useMessages()
const words = computed(() => t.value.workflow.releases)

const day = (value: string | undefined): string => (value ? formatDay(value, 'long') : words.value.noDate)
const rows = computed(() =>
  props.releases.map(({ fileName, release, problems }) => ({
    fileName,
    release,
    problems,
    progress: releaseProgress(release, props.source),
    empty: emptyWord(release, scopeCards(release, props.source))
  }))
)
</script>

<template>
  <table class="closed-releases">
    <thead>
      <tr>
        <th scope="col">{{ words.page.version }}</th>
        <th scope="col">{{ words.page.name }}</th>
        <th scope="col">{{ words.page.status }}</th>
        <th scope="col">{{ words.page.planned }}</th>
        <th scope="col">{{ words.page.released }}</th>
        <th scope="col">{{ words.page.progress }}</th>
      </tr>
    </thead>
    <tbody>
      <tr v-for="row in rows" :key="row.fileName">
        <td>
          <button type="button" class="text-button version" @click="navigation.showRelease(row.fileName)">
            {{ row.release.version }}
          </button>
        </td>
        <td class="name">{{ row.release.name }}<ReleaseProblems :problems="row.problems" /></td>
        <td>{{ words.status[row.release.status] }}</td>
        <td>{{ day(row.release.plannedReleaseDate) }}</td>
        <td>{{ row.release.status === 'released' ? day(row.release.releaseDate) : '' }}</td>
        <td><ReleaseProgress :progress="row.progress" :empty="row.empty" /></td>
      </tr>
    </tbody>
  </table>
</template>

<style scoped>
.closed-releases {
  width: 100%;
  font-size: var(--text-m);
  font-variant-numeric: tabular-nums;
  border-collapse: collapse;
}

th,
td {
  padding: 8px 12px 8px 0;
  text-align: left;
  vertical-align: top;
  border-bottom: 1px solid var(--line);
}

th {
  color: var(--muted);
  font-size: var(--text-s);
  font-weight: 600;
}

.version {
  font-weight: 700;
}

.name {
  overflow-wrap: anywhere;
}
</style>
