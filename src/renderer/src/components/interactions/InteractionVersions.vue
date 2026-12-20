<script setup lang="ts">
/**
 * Die Version im Kopf des App-Rahmens mit ihrer Versionshistorie (agent-driven-interactions/17, Q34): „Version N“
 * öffnet die Liste der Fassungen, die neueste zuerst. Eine frühere lässt sich mit der gezeigten vergleichen und, solange
 * die Frage offen ist, als neuer Stand öffnen. Eine Custom-Seite zeigt nur die Version: Über der Fläche ihres Gastes
 * liegt nichts aus der App, und ihr Paket bleibt nicht im Verlauf.
 */
import { computed, ref } from 'vue'
import type { FrameItem } from '../../../../shared/interactions/frame'
import { currentLocale, useMessages } from '../../composables/use-i18n'
import { useVersionHistory } from '../../composables/use-version-history'
import AppIcon from '../ui/AppIcon.vue'
import DiffBody from '../ui/DiffBody.vue'
import LoadingNotice from '../ui/LoadingNotice.vue'
import ModalDialog from '../ui/ModalDialog.vue'

const props = defineProps<{ item: FrameItem }>()

const t = useMessages()
const words = computed(() => t.value.interactions.versions)
const history = useVersionHistory(() => props.item)
const { entries, loading, compared, problem, restored } = history
const shown = ref(false)
const dates = computed(() => new Intl.DateTimeFormat(currentLocale(), { dateStyle: 'medium', timeStyle: 'short' }))
/** Wiederherstellen nur bei einer offenen Frage; eine beantwortete gehört zu ihrer Fassung. */
const restorable = computed(() => props.item.state === 'pending' || props.item.state === 'published')

function open(): void {
  history.reset()
  shown.value = true
  void history.load()
}
</script>

<template>
  <button
    v-if="item.block"
    type="button"
    class="frame-version button quiet"
    aria-haspopup="dialog"
    data-test="version-history"
    @click="open"
  >
    {{ t.interactions.version(item.version) }}
  </button>
  <span v-else class="frame-version">{{ t.interactions.version(item.version) }}</span>
  <ModalDialog
    v-if="shown"
    class="modal-dialog versions-dialog"
    :aria-label="words.history"
    return-focus
    @close="shown = false"
  >
    <header class="versions-head">
      <h2>{{ words.history }}</h2>
      <button type="button" class="button quiet square" :aria-label="words.close" @click="shown = false">
        <AppIcon name="close" />
      </button>
    </header>
    <p v-if="restored" class="status" role="status" data-test="version-restored">{{ words.restored(restored) }}</p>
    <p v-if="problem" class="problem" role="alert" data-test="version-problem">{{ words.failed[problem] }}</p>
    <LoadingNotice v-if="loading && !entries" :label="words.loading" />
    <ol v-else class="versions" data-test="version-list">
      <li v-for="entry in entries" :key="entry.version" class="version-row">
        <div class="version-main">
          <strong>{{ words.entry(entry.version) }}</strong>
          <span v-if="entry.current" class="status">{{ words.current }}</span>
          <span class="muted">{{ dates.format(entry.savedAt) }}</span>
          <span v-if="entry.restoredFrom" class="muted">{{ words.restoredFrom(entry.restoredFrom) }}</span>
        </div>
        <div v-if="!entry.current" class="version-actions">
          <button
            type="button"
            class="button quiet"
            data-test="version-compare"
            @click="history.compare(entry.version)"
          >
            {{ words.compare }}
          </button>
          <button
            v-if="restorable"
            type="button"
            class="button"
            data-test="version-restore"
            @click="history.restore(entry.version)"
          >
            {{ words.restore }}
          </button>
        </div>
      </li>
    </ol>
    <DiffBody
      v-if="compared"
      :label="words.diff(compared.version, item.version)"
      :view="compared.diff"
      :truncated="false"
      :failure="undefined"
      :words="{ binary: '', empty: words.unchanged, truncated: '' }"
      wrap
    />
  </ModalDialog>
</template>

<style scoped>
.frame-version {
  flex: none;
  color: var(--muted);
}

.versions-dialog {
  display: grid;
  gap: 12px;
  width: min(720px, calc(100vw - 48px));
}

.versions-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.versions-head h2 {
  margin: 0;
  font-size: var(--text-l);
}

.versions {
  display: grid;
  gap: 6px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.version-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 6px 12px;
  padding: 6px 0;
  border-bottom: 1px solid var(--line);
}

.version-main,
.version-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 10px;
  min-width: 0;
}

.problem {
  margin: 0;
  color: var(--danger, var(--text));
}

.status {
  margin: 0;
}
</style>
