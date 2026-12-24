<script setup lang="ts">
/**
 * Die Seite eines Releases: Kopf mit Version, Name, Status, Daten und Fortschritt, darunter die Risiken und der Umfang
 * mit seinen Tickets. Ein offenes Release lässt sich hier ändern, ein abgesagtes wieder planen (`ReleaseForm`); ein
 * veröffentlichtes ist fest und zeigt die ausgelieferten Tickets. Eine ungültige Datei zeigt nur ihren Grund.
 */
import { computed } from 'vue'
import { releaseProgress } from '../../../../../shared/releases/scope'
import { useMessages } from '../../../composables/use-i18n'
import { useOpenFile } from '../../../composables/use-open-file'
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
import ReleaseFacts from './ReleaseFacts.vue'
import ReleaseForm from './ReleaseForm.vue'
import ReleaseProblems from './ReleaseProblems.vue'
import ReleaseProgress from './ReleaseProgress.vue'
import ReleaseRisks from './ReleaseRisks.vue'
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
</script>

<template>
  <section class="page has-back release-page" aria-labelledby="features-title">
    <header>
      <button type="button" class="button quiet back-link" @click="navigation.showReleases()">
        <AppIcon name="back" />{{ words.page.back }}
      </button>
      <h1 id="features-title" tabindex="-1" class="page-title">{{ version }} {{ release?.name }}</h1>
      <template v-if="shown">
        <ReleaseForm v-if="shown.release.status !== 'released'" :entry="shown" />
        <ReleaseFacts :release="shown.release" />
      </template>
      <ReleaseProgress v-if="scope" class="progress" :progress="scope.progress" :empty="scope.empty" />
      <ReleaseProblems v-if="shown" :problems="shown.problems" />
    </header>
    <div class="body">
      <div v-if="invalid" class="invalid">
        <p><AppIcon name="warning" />{{ words.invalid[invalid.reason] }}</p>
        <button type="button" class="button" @click="openFile(invalid.path)">{{ words.openFile }}</button>
      </div>
      <LoadingNotice v-else-if="!scope" :label="words.loading" />
      <template v-else>
        <ReleaseRisks v-if="release && source" :release="release" :source="source" />
        <section v-if="scope.cards.length" class="scope" aria-labelledby="release-scope">
          <h2 id="release-scope">{{ words.page.scope }}</h2>
          <ScopeRows :cards="scope.cards" />
        </section>
      </template>
    </div>
  </section>
</template>

<style scoped>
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
