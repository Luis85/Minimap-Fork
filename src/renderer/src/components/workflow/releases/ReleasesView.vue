<script setup lang="ts">
/**
 * Die Ansicht „Releases“ des Feature Backlogs (releases/04, ADR 0042): offene Releases als Bahnen, abgeschlossene als
 * Liste, oder die Seite eines Releases. Beobachtet die Dateien, solange sie zu sehen ist; ein Wechsel zwischen Liste und
 * Seite beobachtet nicht neu.
 */
import { computed, onBeforeUnmount } from 'vue'
import { useMessages } from '../../../composables/use-i18n'
import { useReleasesStore } from '../../../stores/releases'
import { useViewStore } from '../../../stores/view'
import { useWorkflowDialogsStore } from '../../../stores/workflow-dialogs'
import { useWorkflowSessionsStore } from '../../../stores/workflow-sessions'
import { useWorkflowStateStore } from '../../../stores/workflow-state'
import type { ReleaseSource } from '../../../workflow/releases-view'
import AppIcon from '../../ui/AppIcon.vue'
import LoadingNotice from '../../ui/LoadingNotice.vue'
import ClosedReleases from './ClosedReleases.vue'
import InvalidReleases from './InvalidReleases.vue'
import ReleaseLane from './ReleaseLane.vue'
import ReleasePage from './ReleasePage.vue'
import ReleasesHeader from './ReleasesHeader.vue'

const board = useWorkflowStateStore()
const sessions = useWorkflowSessionsStore()
const releases = useReleasesStore()
const dialogs = useWorkflowDialogsStore()
const view = useViewStore()
const t = useMessages()

onBeforeUnmount(releases.watch())

const words = computed(() => t.value.workflow.releases)
const list = computed(() => view.releasePlace?.list ?? 'open')
const fileName = computed(() => view.releasePlace?.fileName)
const entry = computed(() => {
  const { open, closed, invalid } = releases.lists
  return [...open, ...closed, ...invalid].find((one) => one.fileName === fileName.value)
})
/** Erst mit Stand und Konfiguration des Boards: Vorher hieße jeder Eintrag „nicht gefunden“. */
const source = computed<ReleaseSource | undefined>(() =>
  board.snapshot && board.config
    ? {
        features: board.features,
        tickets: board.tickets,
        epics: board.config.epics,
        doneInMain: board.doneInMain,
        sessionState: sessions.sessionState
      }
    : undefined
)
const problem = computed(() => releases.folder?.problem)
const filled = computed(() => !!releases.folder?.files.length)
const newRelease = (): void => void dialogs.show({ kind: 'new-release' })
</script>

<template>
  <ReleasePage v-if="fileName !== undefined" :key="fileName" :file-name="fileName" :entry="entry" :source="source" />
  <section v-else class="page releases" aria-labelledby="features-title">
    <ReleasesHeader :list="list" :filled="filled" @create="newRelease" />
    <div class="body">
      <p v-if="problem" class="notice" role="status"><AppIcon name="warning" /> {{ words.folder[problem] }}</p>
      <LoadingNotice v-else-if="!releases.folder || !source" :label="words.loading" />
      <div v-else-if="!filled" class="empty">
        <button type="button" class="button primary" @click="newRelease">{{ words.newRelease }}</button>
      </div>
      <template v-else>
        <InvalidReleases v-if="releases.lists.invalid.length" :files="releases.lists.invalid" />
        <ClosedReleases
          v-if="list === 'closed' && releases.lists.closed.length"
          :releases="releases.lists.closed"
          :source="source"
        />
        <div v-else-if="list === 'open'" class="lanes">
          <ReleaseLane v-for="one in releases.lists.open" :key="one.fileName" :entry="one" :source="source" />
        </div>
      </template>
    </div>
  </section>
</template>

<style scoped>
.releases > .body {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

/* Die Bahnen rollen nebeneinander, jede für sich senkrecht. */
.lanes {
  display: flex;
  flex: 1;
  gap: 12px;
  min-height: 240px;
  padding-bottom: 4px;
  overflow-x: auto;
}

.empty {
  display: grid;
  flex: 1;
  place-items: center;
}

.notice .ui-icon {
  width: 14px;
  height: 14px;
}
</style>
