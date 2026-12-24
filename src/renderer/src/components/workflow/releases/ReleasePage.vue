<script setup lang="ts">
/**
 * Die Seite eines Releases, nur zum Lesen: Kopf mit Version, Name, Status, Daten und Fortschritt, darunter der Umfang
 * mit seinen Tickets; veröffentlicht sind es die ausgelieferten. Eine ungültige Datei zeigt nur ihren Grund.
 */
import { computed } from 'vue'
import { releaseProgress } from '../../../../../shared/releases/scope'
import { useMessages } from '../../../composables/use-i18n'
import { useOpenFile } from '../../../composables/use-open-file'
import { formatDay } from '../../../costs/format'
import { useWorkflowNavigationStore } from '../../../stores/workflow-navigation'
import {
  emptyWord,
  scopeCards,
  type InvalidRelease,
  type ReleaseSource,
  type ShownRelease
} from '../../../workflow/releases-view'
import AppIcon from '../../ui/AppIcon.vue'
import LoadingNotice from '../../ui/LoadingNotice.vue'
import ReleaseProblems from './ReleaseProblems.vue'
import ReleaseProgress from './ReleaseProgress.vue'
import ScopeRows from './ScopeRows.vue'

const props = defineProps<{
  fileName: string
  /** Die Datei, wie sie gelesen ist; ohne sie wird noch gelesen. */
  entry: ShownRelease | InvalidRelease | undefined
  /** Das Board; fehlt es, wird noch gelesen. */
  source: ReleaseSource | undefined
}>()

const navigation = useWorkflowNavigationStore()
const openFile = useOpenFile()
const t = useMessages()
const words = computed(() => t.value.workflow.releases)

const shown = computed(() => (props.entry && 'release' in props.entry ? props.entry : undefined))
const invalid = computed(() => (props.entry && 'reason' in props.entry ? props.entry : undefined))
const release = computed(() => shown.value?.release)
const scope = computed(() => {
  if (!release.value || !props.source) return undefined
  const cards = scopeCards(release.value, props.source)
  return { cards, progress: releaseProgress(release.value, props.source), empty: emptyWord(cards) }
})
const version = computed(() =>
  invalid.value ? props.fileName : (release.value?.version ?? props.fileName.replace(/\.md$/, ''))
)
const facts = computed(() => {
  const one = release.value
  if (!one) return []
  const day = (value: string | undefined): string => (value ? formatDay(value, 'long') : words.value.noDate)
  return [
    { key: 'status', term: words.value.page.status, text: words.value.status[one.status] },
    { key: 'planned', term: words.value.page.planned, text: day(one.plannedReleaseDate) },
    ...(one.status === 'released'
      ? [{ key: 'released', term: words.value.page.released, text: day(one.releaseDate) }]
      : [])
  ]
})
</script>

<template>
  <section class="page has-back release-page" aria-labelledby="features-title">
    <header>
      <button type="button" class="button quiet back-link" @click="navigation.showReleases()">
        <AppIcon name="back" />{{ words.page.back }}
      </button>
      <h1 id="features-title" tabindex="-1" class="page-title">{{ version }} {{ release?.name }}</h1>
      <dl v-if="facts.length" class="facts">
        <div v-for="fact in facts" :key="fact.key">
          <dt>{{ fact.term }}</dt>
          <dd>{{ fact.text }}</dd>
        </div>
      </dl>
      <ReleaseProgress v-if="scope" class="progress" :progress="scope.progress" :empty="scope.empty" />
      <ReleaseProblems v-if="shown" :problems="shown.problems" />
    </header>
    <div class="body">
      <div v-if="invalid" class="invalid">
        <p><AppIcon name="warning" />{{ words.invalid[invalid.reason] }}</p>
        <button type="button" class="button" @click="openFile(invalid.path)">{{ words.openFile }}</button>
      </div>
      <LoadingNotice v-else-if="!scope" :label="words.loading" />
      <section v-else-if="scope.cards.length" class="scope" aria-labelledby="release-scope">
        <h2 id="release-scope">{{ words.page.scope }}</h2>
        <ScopeRows :cards="scope.cards" />
      </section>
    </div>
  </section>
</template>

<style scoped>
.facts {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 28px;
  margin: 4px 0;
}

.facts dt {
  color: var(--muted);
  font-size: var(--text-s);
  font-weight: 600;
}

.facts dd {
  margin: 2px 0 0;
  font-variant-numeric: tabular-nums;
}

.progress {
  width: min(100%, 520px);
}

.scope {
  max-width: 860px;
}

.scope h2 {
  margin: 0 0 8px;
  font-size: var(--text-base);
  font-weight: 700;
}

.invalid p {
  display: flex;
  align-items: center;
  gap: 6px;
  margin: 0 0 10px;
}

.invalid .ui-icon {
  width: 14px;
  height: 14px;
  color: var(--muted);
}
</style>
