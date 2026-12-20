<script setup lang="ts">
/**
 * „Exportieren“ im Kopf des App-Rahmens (agent-driven-interactions/24; Q35, Q40): Der Dialog nennt die gemerkten
 * Versionen (vorgewählt die gezeigte), die Formate, private Teile zum ausdrücklichen Mitnehmen (nichts vorgewählt),
 * aktiven Inhalt und die Grenzen ohne App, alles vor dem Export. „Exportieren“ fragt im Hauptprozess nach dem Ziel;
 * der Stand entsteht dort aus der gemerkten Fassung. Das Ergebnis steht als Wort im Dialog.
 */
import { computed, ref, shallowRef, watch } from 'vue'
import type { FrameItem } from '../../../../shared/interactions/frame'
import type {
  ExportFormat,
  ExportReason,
  ExportSelection,
  OfflineLimit
} from '../../../../shared/interactions/export/document'
import { api } from '../../app/api'
import { useMessages } from '../../composables/use-i18n'
import { reportError } from '../../errors/report-error'
import { useInteractionExportStore } from '../../stores/interaction-export'
import AppIcon from '../ui/AppIcon.vue'
import LoadingNotice from '../ui/LoadingNotice.vue'
import ModalDialog from '../ui/ModalDialog.vue'

const props = defineProps<{ item: FrameItem }>()

interface Preview {
  offer: ExportSelection
  limits: OfflineLimit[]
  active?: 'embedded_code'
  formats: ExportFormat[]
}

const SELECTABLE = ['answers', 'quizKey', 'quizAttempts'] as const

const t = useMessages()
const exporting = useInteractionExportStore()
const shown = ref(false)
const versions = shallowRef<number[]>()
const chosen = ref(props.item.version)
const format = ref<ExportFormat>('html')
const selection = ref<ExportSelection>({ answers: false, quizKey: false, quizAttempts: false })
const preview = shallowRef<Preview>()
const busy = ref(false)
const outcome = ref<{ status: 'written' | 'cancelled' } | { reason: ExportReason }>()

const offered = computed(() => SELECTABLE.filter((key) => preview.value?.offer[key]))
const outcomeWord = computed(() => {
  const done = outcome.value
  if (!done) return undefined
  return 'reason' in done
    ? t.value.interactions.export.failed[done.reason]
    : t.value.interactions.export.status[done.status]
})

async function readVersions(): Promise<void> {
  try {
    const read = await api.interactions.versions({ interactionId: props.item.interactionId })
    versions.value = 'reason' in read ? [props.item.version] : read.map(({ version }) => version)
  } catch (error) {
    reportError('Versionen für den Export', error)
    versions.value = [props.item.version]
  }
}

async function readPreview(version: number): Promise<void> {
  preview.value = undefined
  try {
    const read = await api.interactionExport.preview({ interactionId: props.item.interactionId, version })
    if ('reason' in read) {
      outcome.value = { reason: read.reason }
      return
    }
    preview.value = read
    if (!read.formats.includes(format.value)) format.value = read.formats[0] ?? 'html'
  } catch (error) {
    reportError('Vorschau des Exports', error)
  }
}

watch(chosen, (version) => {
  if (!shown.value) return
  outcome.value = undefined
  selection.value = { answers: false, quizKey: false, quizAttempts: false }
  void readPreview(version)
})

async function show(): Promise<void> {
  shown.value = true
  chosen.value = props.item.version
  outcome.value = undefined
  versions.value = undefined
  selection.value = { answers: false, quizKey: false, quizAttempts: false }
  await Promise.all([readVersions(), readPreview(props.item.version)])
}

async function start(): Promise<void> {
  if (busy.value || !preview.value) return
  busy.value = true
  outcome.value = undefined
  try {
    outcome.value = await exporting.run({
      interactionId: props.item.interactionId,
      version: chosen.value,
      format: format.value,
      selection: { ...selection.value }
    })
  } catch (error) {
    reportError('Interaktion exportieren', error)
    outcome.value = { reason: 'unavailable' }
  } finally {
    busy.value = false
  }
}

function close(): void {
  if (!busy.value) shown.value = false
}
</script>

<template>
  <button type="button" class="button quiet" aria-haspopup="dialog" data-test="export-open" @click="show()">
    {{ t.interactions.export.open }}
  </button>
  <ModalDialog
    v-if="shown"
    class="modal-dialog form-dialog interaction-export"
    aria-labelledby="export-title"
    :busy="busy"
    return-focus
    @close="close"
  >
    <header class="dialog-heading">
      <h1 id="export-title">{{ t.interactions.export.title }}</h1>
      <button type="button" class="button quiet close" :aria-label="t.interactions.export.close" @click="close">
        <AppIcon name="close" />
      </button>
    </header>
    <form @submit.prevent="start()">
      <LoadingNotice v-if="!versions" :label="t.interactions.export.loading" />
      <fieldset v-else class="group">
        <legend>{{ t.interactions.export.versionLabel }}</legend>
        <label v-for="version in versions" :key="version" class="choice">
          <input v-model="chosen" type="radio" name="export-version" :value="version" :disabled="busy" />
          {{ t.interactions.export.version(version, version === item.version) }}
        </label>
      </fieldset>
      <template v-if="preview">
        <fieldset class="group">
          <legend>{{ t.interactions.export.formatLabel }}</legend>
          <label v-for="one in preview.formats" :key="one" class="choice">
            <input v-model="format" type="radio" name="export-format" :value="one" :disabled="busy" />
            {{ t.interactions.export.formats[one] }}
          </label>
        </fieldset>
        <fieldset v-if="offered.length" class="group" data-test="export-include">
          <legend>{{ t.interactions.export.includeLabel }}</legend>
          <label v-for="key in offered" :key="key" class="choice">
            <input v-model="selection[key]" type="checkbox" :disabled="busy" :data-test="`export-${key}`" />
            {{ t.interactions.export.include[key] }}
          </label>
        </fieldset>
        <p v-if="preview.active" class="active" data-test="export-active">
          <strong>{{ t.interactions.export.active }}</strong> · {{ t.interactions.export.activeWithheld }}
        </p>
        <div class="group">
          <h2 class="label">{{ t.interactions.export.limitsLabel }}</h2>
          <ul class="limits" data-test="export-limits">
            <li v-for="limit in preview.limits" :key="limit">{{ t.interactions.export.limits[limit] }}</li>
          </ul>
        </div>
      </template>
      <LoadingNotice v-else-if="!outcome" :label="t.interactions.export.loading" />
      <p v-if="outcomeWord" class="outcome" role="status" data-test="export-outcome">{{ outcomeWord }}</p>
      <div class="actions">
        <button type="button" class="button quiet" :disabled="busy" @click="close">
          {{ t.interactions.export.cancel }} <kbd>Esc</kbd>
        </button>
        <button type="submit" class="button primary" :disabled="busy || !preview" data-test="export-start">
          {{ t.interactions.export.start }} <kbd>Enter</kbd>
        </button>
      </div>
    </form>
  </ModalDialog>
</template>

<style scoped>
.group {
  display: grid;
  gap: 2px;
  margin: 0 0 12px;
  padding: 0;
  border: 0;
}

.group legend,
.label {
  margin: 0 0 4px;
  padding: 0;
  color: var(--muted);
  font-size: var(--text-s);
  font-weight: normal;
}

.choice {
  display: flex;
  gap: 8px;
  align-items: center;
  padding: 2px 0;
}

.limits {
  margin: 0;
  padding-left: 18px;
}

.active,
.outcome {
  margin: 0 0 12px;
}
</style>
