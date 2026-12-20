<script setup lang="ts">
/**
 * Die Markierungen einer Frage (agent-driven-interactions/18, bedienung.md „Prüfen und überarbeiten“): je Eintrag Ort,
 * Fassung, Kommentar und Statuswort, die neuesten zuerst. Verwaiste stehen in einer eigenen Gruppe und bleiben dort
 * auffindbar; der Rahmen verschiebt sie nicht. „Rückfrage“ meldet die Fundstelle an den Aufrufer (Leiste oder Composer).
 */
import { computed } from 'vue'
import type { Annotation } from '../../../../shared/interactions/annotations'
import type { FrameItem } from '../../../../shared/interactions/frame'
import { useMessages } from '../../composables/use-i18n'
import { anchorLabel, markerGroups, markTargetsOf } from '../../interactions/feedback-view'

/** `askRefusal`: warum die Rückfrage gerade nicht geht; steht als Titel am Knopf. */
const props = defineProps<{ item: FrameItem; askRefusal?: string | undefined }>()
const emit = defineEmits<{ ask: [place: string] }>()

const t = useMessages()
const words = computed(() => t.value.interactions.feedback)
const groups = computed(() => markerGroups(props.item))
const targets = computed(() => markTargetsOf(props.item))
const label = (one: Annotation) => anchorLabel(one.anchor, targets.value, words.value)
/** Die Fundstelle, wie die Rückfrage sie nennt: Fassung und Ort. */
const placeOf = (one: Annotation) => `${words.value.version(one.version)} · ${label(one)}`
</script>

<template>
  <div v-if="item.annotations?.length" class="markers">
    <h3 class="markers-title">{{ words.markers }}</h3>
    <ul class="marker-list" data-test="markers">
      <li v-for="one in groups.placed" :key="one.eventId" class="marker" :data-event="one.eventId">
        <span class="where" dir="auto">{{ label(one) }}</span>
        <span class="meta">{{ words.version(one.version) }} · {{ words.sent }}</span>
        <span class="comment" dir="auto">{{ one.comment }}</span>
        <button
          type="button"
          class="button quiet small"
          :disabled="askRefusal !== undefined"
          :title="askRefusal"
          @click="emit('ask', placeOf(one))"
        >
          {{ words.ask }}
        </button>
      </li>
    </ul>
    <template v-if="groups.orphaned.length">
      <h4 class="markers-title" data-test="orphaned">{{ words.orphaned(groups.orphaned.length) }}</h4>
      <ul class="marker-list">
        <li v-for="one in groups.orphaned" :key="one.eventId" class="marker orphaned" :data-event="one.eventId">
          <span class="where" dir="auto">{{ label(one) }}</span>
          <span class="meta">{{ words.version(one.version) }} · {{ words.orphanedWord }}</span>
          <span class="comment" dir="auto">{{ one.comment }}</span>
          <button
            type="button"
            class="button quiet small"
            :disabled="askRefusal !== undefined"
            :title="askRefusal"
            @click="emit('ask', placeOf(one))"
          >
            {{ words.ask }}
          </button>
        </li>
      </ul>
    </template>
  </div>
</template>

<style scoped>
.markers {
  display: grid;
  gap: 6px;
  min-width: 0;
}

.markers-title {
  margin: 0;
  font-size: var(--text-s);
  color: var(--muted);
}

.marker-list {
  display: grid;
  gap: 4px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.marker {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 2px 8px;
  overflow-wrap: anywhere;
}

.where {
  font-weight: 600;
}

.meta {
  color: var(--muted);
  font-size: var(--text-s);
}

.comment {
  flex: 1 1 16ch;
  min-width: 0;
}
</style>
