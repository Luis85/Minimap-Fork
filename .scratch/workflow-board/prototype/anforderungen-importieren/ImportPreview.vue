<script setup lang="ts">
/**
 * „Vorschau“: was „Importieren“ anlegt, als Zahl mit Wort (Spec Entscheidungen 6 und 10). Problemzeilen (Elternteil
 * nicht gefunden, doppelte Namen, ohne Feature) klappen ihre Dateien auf; lange Listen enden mit „und n weitere“.
 */
import { computed, onMounted, useId, useTemplateRef } from 'vue'
import { useMessages } from '@src/renderer/src/composables/use-i18n'
import AppIcon from '@src/renderer/src/components/ui/AppIcon.vue'
import type { Preview, ProblemKind } from './modell'

/** So viele Dateien zeigt eine Problemzeile, der Rest steht als Zahl. */
const shownFiles = 10

const props = defineProps<{ preview: Preview; openProblems: readonly ProblemKind[] }>()
const emit = defineEmits<{ problem: [kind: ProblemKind, open: boolean] }>()
const t = useMessages()
const words = computed(() => t.value.workflow.requirementsImport.preview)
const id = useId()
const section = useTemplateRef('section')

// Die Vorschau steht unter den Tabellen: Sie rollt beim Erscheinen in den Blick, der Fuß mit „Importieren“ bleibt stehen.
// Erst nach dem Fokus, den der Dialog beim Öffnen setzt; der rollte sonst wieder nach oben.
onMounted(() => requestAnimationFrame(() => section.value?.scrollIntoView({ block: 'end' })))

const problems = computed(() =>
  props.preview.problems.map(({ kind, files }) => ({
    kind,
    label: words.value[kind](files.length),
    files: files.slice(0, shownFiles),
    rest: Math.max(0, files.length - shownFiles),
    open: props.openProblems.includes(kind)
  }))
)

const toggled = (kind: ProblemKind, event: Event): void =>
  emit('problem', kind, (event.target as HTMLDetailsElement).open)
</script>

<template>
  <section ref="section" class="import-section" :aria-labelledby="`${id}-title`" aria-live="polite">
    <h2 :id="`${id}-title`">{{ words.title }}</h2>
    <ul class="import-counts">
      <li>
        {{ words.epics(preview.epics.fresh + preview.epics.reused) }}
        <span class="split">{{ words.epicsSplit(preview.epics.fresh, preview.epics.reused) }}</span>
      </li>
      <li>{{ words.features(preview.features) }}</li>
      <li>{{ words.tickets(preview.tickets) }}</li>
      <li>{{ words.skipped(preview.skipped) }}</li>
      <li>{{ words.alreadyImported(preview.alreadyImported) }}</li>
    </ul>
    <details
      v-for="problem in problems"
      :key="problem.kind"
      class="import-problem"
      :open="problem.open"
      @toggle="toggled(problem.kind, $event)"
    >
      <summary><AppIcon name="right" class="small chev" />{{ problem.label }}</summary>
      <ul class="import-files">
        <li v-for="file in problem.files" :key="file"><code>{{ file }}</code></li>
        <li v-if="problem.rest">{{ words.more(problem.rest) }}</li>
      </ul>
    </details>
  </section>
</template>
