<script setup lang="ts">
/**
 * Die Seite eines Releases: Kopf mit Version, Name, Status, Daten und Fortschritt, darunter die Reiter: „Umfang“ mit
 * Risiken und Tickets, „Freigabe“ mit den Kriterien, „Release Notes“ mit ihrem Abschnitt. Ein offenes Release lässt sich hier ändern, ein abgesagtes wieder planen (`ReleaseForm`); „Veröffentlichen …“
 * hält ein offenes fest (D9), danach zeigt es die ausgelieferten Tickets. Eine ungültige Datei zeigt nur ihren Grund.
 */
import { computed, nextTick, ref, useTemplateRef, watch } from 'vue'
import { isOpenRelease } from '../../../../../shared/releases/model'
import { releaseProgress } from '../../../../../shared/releases/scope'
import { useMessages } from '../../../composables/use-i18n'
import { useOpenFile } from '../../../composables/use-open-file'
import { useReleaseEditsStore } from '../../../stores/release-edits'
import { useWorkflowDialogsStore } from '../../../stores/workflow-dialogs'
import { useWorkflowNavigationStore } from '../../../stores/workflow-navigation'
import { criteriaView } from '../../../workflow/release-criteria'
import {
  emptyWord,
  scopeCards,
  type InvalidRelease,
  type ReleaseSource,
  type ShownRelease
} from '../../../workflow/releases-view'
import AppIcon from '../../ui/AppIcon.vue'
import LoadingNotice from '../../ui/LoadingNotice.vue'
import ReleaseCriteria from './ReleaseCriteria.vue'
import ReleaseFacts from './ReleaseFacts.vue'
import ReleaseForm from './ReleaseForm.vue'
import ReleaseNotes from './ReleaseNotes.vue'
import ReleaseProblems from './ReleaseProblems.vue'
import ReleaseProgress from './ReleaseProgress.vue'
import ReleaseScope from './ReleaseScope.vue'
import ReleaseTabs from './ReleaseTabs.vue'

const props = defineProps<{
  fileName: string
  /** Die Datei, wie sie gelesen ist; ohne sie wird noch gelesen. */
  entry: ShownRelease | InvalidRelease | undefined
  /** Das Board; fehlt es, wird noch gelesen. */
  source: ReleaseSource | undefined
}>()

const navigation = useWorkflowNavigationStore()
const dialogs = useWorkflowDialogsStore()
const edits = useReleaseEditsStore()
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
const criteria = computed(() =>
  release.value && props.source
    ? criteriaView(edits.criteriaOf(props.fileName, release.value), props.source)
    : undefined
)

const tab = ref<'scope' | 'criteria' | 'notes'>('scope')
const tabs = computed(() => [
  { key: 'scope' as const, label: words.value.page.scope },
  { key: 'criteria' as const, label: words.value.criteria.tab, open: criteria.value?.open ?? 0 },
  { key: 'notes' as const, label: words.value.notes.tab }
])
const version = computed(() =>
  invalid.value ? props.fileName : (release.value?.version ?? props.fileName.replace(/\.md$/, ''))
)

const publishable = computed(() => !!release.value && isOpenRelease(release.value))
const publish = (): void => void dialogs.show({ kind: 'publish-release', fileName: props.fileName })

// Nach dem Veröffentlichen gibt es den Knopf nicht mehr, von dem der Dialog kam: Der Fokus geht auf die Überschrift.
const heading = useTemplateRef('heading')
watch(publishable, async (open) => {
  await nextTick()
  if (!open && document.activeElement === document.body) heading.value?.focus({ preventScroll: true })
})
</script>

<template>
  <section class="page has-back release-page" aria-labelledby="features-title">
    <header>
      <button type="button" class="button quiet back-link" @click="navigation.showReleases()">
        <AppIcon name="back" />{{ words.page.back }}
      </button>
      <div class="title-row">
        <h1 id="features-title" ref="heading" tabindex="-1" class="page-title">{{ version }} {{ release?.name }}</h1>
        <!-- Ungespeicherte Eingaben gingen verloren: Danach ist das Release fest. -->
        <button
          v-if="publishable"
          type="button"
          class="button primary"
          :disabled="!source || edits.isEdited(fileName)"
          @click="publish"
        >
          {{ words.publish.open }}
        </button>
      </div>
      <template v-if="shown">
        <ReleaseForm v-if="shown.release.status !== 'released'" :entry="shown" />
        <ReleaseFacts :release="shown.release" />
      </template>
      <ReleaseProgress v-if="scope" class="progress" :progress="scope.progress" :empty="scope.empty" />
      <ReleaseProblems v-if="shown" :problems="shown.problems" />
      <ReleaseTabs v-if="scope" v-model="tab" :tabs="tabs" />
    </header>
    <div class="body">
      <div v-if="invalid" class="invalid">
        <p><AppIcon name="warning" />{{ words.invalid[invalid.reason] }}</p>
        <button type="button" class="button" @click="openFile(invalid.path)">{{ words.openFile }}</button>
      </div>
      <div
        v-else-if="shown && source && scope && criteria"
        id="release-panel"
        role="tabpanel"
        :aria-labelledby="`release-tab-${tab}`"
      >
        <ReleaseScope v-if="tab === 'scope'" :release="shown.release" :source="source" :cards="scope.cards" />
        <ReleaseCriteria v-else-if="tab === 'criteria'" :entry="shown" :view="criteria" />
        <ReleaseNotes v-else :entry="shown" />
      </div>
      <LoadingNotice v-else :label="words.loading" />
    </div>
  </section>
</template>

<style scoped>
.progress {
  width: min(100%, 520px);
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
