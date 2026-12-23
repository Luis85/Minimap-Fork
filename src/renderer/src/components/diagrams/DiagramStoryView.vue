<script setup lang="ts">
/**
 * Eine Diagrammdatei als Story (agent-driven-interactions/74): links die Schritte, daneben Überschrift, Text und Bild
 * (`DiagramStepPicture.vue`). Nur zum Lesen. Dieselbe Story wie auf der Seite, die
 * `diagrams.mjs story` schreibt, mit den Bildern aus demselben Zeichner.
 */
import { computed, nextTick, useTemplateRef, watch } from 'vue'
import type { PaneId } from '../../../../shared/pane'
import { useDiagramStory } from '../../composables/use-diagram-story'
import { useMessages } from '../../composables/use-i18n'
import type { ViewMode } from '../../preview/file-view'
import LoadingNotice from '../ui/LoadingNotice.vue'
import DiagramStepPicture from './DiagramStepPicture.vue'

const props = defineProps<{ path: string; pane: PaneId; active: boolean }>()
const emit = defineEmits<{ mode: [mode: ViewMode]; close: [] }>()

const t = useMessages()
const { mode, story, at, stop, picture, failed, sources, go } = useDiagramStory({ path: props.path, pane: props.pane })
watch(mode, (now) => emit('mode', now), { immediate: true })

const count = computed(() => story.value?.stops.length ?? 0)
const heading = useTemplateRef<HTMLElement>('heading')
const scroller = useTemplateRef<HTMLElement>('scroller')

/** Wechselt den Schritt; der Fokus geht auf seine Überschrift, damit auch eine Vorlesehilfe ihn nennt. */
async function show(to: number): Promise<void> {
  const before = at.value
  go(to)
  if (at.value === before) return
  await nextTick()
  scroller.value?.scrollTo?.({ top: 0 })
  heading.value?.focus({ preventScroll: true })
}

const onSelect = (event: Event): void => void show(Number((event.target as HTMLSelectElement).value))

function onKey(event: KeyboardEvent): void {
  if (event.target instanceof HTMLSelectElement) return
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
  const to = { ArrowLeft: at.value - 1, ArrowRight: at.value + 1, Home: 0, End: count.value - 1 }[event.key]
  // Ein Bild, das breiter ist als das Feld, rollt mit den Pfeiltasten.
  const frame = (event.target as HTMLElement).closest('.picture')
  if (to === undefined || (frame && frame.scrollWidth > frame.clientWidth)) return
  event.preventDefault()
  void show(to)
}
</script>

<template>
  <div class="diagram-story" role="group" :aria-label="story?.title ?? t.diagramView.title" @keydown="onKey">
    <LoadingNotice v-if="mode === 'loading'" class="wait" :label="t.diagramView.loading" />
    <template v-else-if="story && stop">
      <div class="story-layout">
        <nav v-if="count > 1" class="steps" :aria-label="t.diagramStory.steps">
          <ol>
            <li v-for="(each, index) in story.stops" :key="index">
              <button type="button" :aria-current="index === at ? 'step' : undefined" @click="show(index)">
                <span class="number" aria-hidden="true">{{ index + 1 }}</span>
                <span>{{ each.title }}</span>
              </button>
            </li>
          </ol>
        </nav>
        <div ref="scroller" class="step">
          <h2 ref="heading" tabindex="-1">{{ stop.title }}</h2>
          <p v-if="stop.text" class="text">{{ stop.text }}</p>
          <p v-if="failed" class="notice-banner" role="alert">{{ t.diagramView.failed }}</p>
          <DiagramStepPicture v-if="picture" :key="at" :picture="picture" :sources="sources" />
        </div>
      </div>
      <footer v-if="count > 1" class="story-bar">
        <span class="muted">{{ t.diagramStory.step(at + 1, count) }}</span>
        <select class="step-select" :aria-label="t.diagramStory.steps" :value="at" @change="onSelect">
          <option v-for="(each, index) in story.stops" :key="index" :value="index">
            {{ index + 1 }} · {{ each.title }}
          </option>
        </select>
        <button type="button" class="button" :aria-disabled="at === 0" @click="show(at - 1)">
          {{ t.diagramStory.previous }}
        </button>
        <button
          type="button"
          class="button"
          :class="{ primary: at < count - 1 }"
          :aria-disabled="at === count - 1"
          @click="show(at + 1)"
        >
          {{ t.diagramStory.next }}
        </button>
      </footer>
    </template>
  </div>
</template>

<style scoped>
.diagram-story {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
  height: 100%;
  container-type: inline-size;
}
.wait {
  margin: auto;
}
.story-layout {
  display: flex;
  flex: 1;
  min-height: 0;
}
.steps {
  flex: none;
  width: 216px;
  padding: 20px 8px;
  overflow-y: auto;
  border-right: 1px solid var(--line);
}
.steps ol {
  margin: 0;
  padding: 0;
  list-style: none;
}
.steps button {
  display: flex;
  gap: 8px;
  width: 100%;
  padding: 6px 10px;
  border: 0;
  border-radius: var(--radius-m);
  background: none;
  color: var(--muted);
  font: inherit;
  font-size: var(--text-m);
  line-height: 1.4;
  text-align: left;
}
.steps button:hover {
  background: var(--hover);
  color: var(--text);
}
.steps button[aria-current] {
  background: var(--surface);
  color: var(--text);
  font-weight: 600;
}
.number {
  min-width: 1.2em;
  font-variant-numeric: tabular-nums;
}
.step {
  flex: 1;
  min-width: 0;
  padding: 24px clamp(16px, 3.2cqw, 40px);
  overflow-y: auto;
}
.step h2 {
  margin: 0;
  font-size: var(--text-display);
  line-height: 1.2;
  text-wrap: balance;
}
.step h2:focus {
  outline: none;
}
.text {
  max-width: 68ch;
  margin: 6px 0 0;
  font-size: var(--text-l);
  line-height: 1.5;
  text-wrap: pretty;
}
.story-bar {
  display: flex;
  flex: none;
  gap: 8px;
  align-items: center;
  padding: 10px clamp(16px, 3.2cqw, 40px);
  border-top: 1px solid var(--line);
}
.story-bar .muted {
  margin-right: auto;
  font-size: var(--text-m);
}
.step-select {
  display: none;
  min-width: 0;
  max-width: 320px;
  text-overflow: ellipsis;
}
/* Neben den Schritten bliebe dem Bild zu wenig Breite; dann stehen sie unten zur Auswahl. */
@container (width < 1120px) {
  .steps {
    display: none;
  }
  .step-select {
    display: block;
  }
  .step,
  .story-bar {
    padding-inline: 16px;
  }
}
</style>
