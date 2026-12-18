<script setup lang="ts">
/** Das Ergebnis: angelegte Dateien je Stufe und gescheiterte mit Grund aus der geschlossenen Menge des Datei-Ports. */
import { computed } from 'vue'
import { fileReasonText } from '@src/shared/file-problem'
import { useMessages } from '@src/renderer/src/composables/use-i18n'
import AppIcon from '@src/renderer/src/components/ui/AppIcon.vue'
import type { ImportPhase } from './modell'

const props = defineProps<{ result: Extract<ImportPhase, { kind: 'done' }> }>()
const t = useMessages()
const words = computed(() => t.value.workflow.requirementsImport)

const split = computed(() =>
  [
    words.value.preview.epics(props.result.epics),
    words.value.preview.features(props.result.features),
    words.value.preview.tickets(props.result.tickets)
  ].join(' · ')
)
const failed = computed(() =>
  props.result.failed.map(({ path, reason }) => ({ path, reason: fileReasonText(reason, t.value.failures.file) }))
)
</script>

<template>
  <section class="import-section" role="status">
    <p class="import-created"><AppIcon name="check" class="small" />{{ words.result.created(result.created) }}</p>
    <p class="hint">{{ split }}</p>
    <details v-if="failed.length" class="import-problem import-failed" open>
      <summary><AppIcon name="right" class="small chev" />{{ words.result.failed(failed.length) }}</summary>
      <ul class="import-files">
        <li v-for="file in failed" :key="file.path"><code>{{ file.path }}</code> {{ file.reason }}</li>
      </ul>
    </details>
  </section>
</template>
