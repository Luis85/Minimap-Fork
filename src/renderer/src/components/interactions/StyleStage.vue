<script setup lang="ts">
/**
 * Die große Probe der Stilauswahl (agent-driven-interactions/47): der aktuelle Entwurf (vor der ersten Wahl die
 * erste Richtung als Vorschau) und, wenn ein Stand gemerkt ist, beide nebeneinander wie im Vergleich (Ticket 36):
 * unter `COMPARE_NARROW_WIDTH` untereinander. Die Unterschiede stehen als Wörter darüber, nicht nur im Bild.
 */
import { computed } from 'vue'
import type { StyleLook } from '../../../../shared/interactions/quick/style'
import { useMessages } from '../../composables/use-i18n'
import { changedProperties } from '../../interactions/style-view'
import StyleSpecimen from './StyleSpecimen.vue'

const props = defineProps<{
  look: StyleLook
  label: string
  chosen: boolean
  pinned?: { look: StyleLook; label: string } | undefined
  disabled?: boolean
}>()
const emit = defineEmits<{ pin: [] }>()

const t = useMessages()
const words = computed(() => t.value.interactions.style)
const current = computed(() => (props.chosen ? words.value.draft(props.label) : words.value.preview(props.label)))
const difference = computed(() => {
  if (!props.pinned) return ''
  const changed = changedProperties(props.pinned.look, props.look)
  return changed.length
    ? words.value.differs(changed.map((property) => words.value.properties[property]))
    : words.value.same
})
</script>

<template>
  <section class="style-stage" data-test="style-stage">
    <div class="bar">
      <span v-if="pinned" class="difference" data-test="style-difference">{{ difference }}</span>
      <button
        type="button"
        class="button quiet"
        :aria-pressed="Boolean(pinned)"
        :disabled="disabled"
        data-test="style-pin"
        @click="emit('pin')"
      >
        {{ pinned ? words.unpin : words.pin }}
      </button>
    </div>
    <div class="panes" :class="{ both: pinned }">
      <figure v-if="pinned" class="pane" data-test="style-pinned">
        <figcaption dir="auto">{{ words.pinned(pinned.label) }}</figcaption>
        <StyleSpecimen :look="pinned.look" />
      </figure>
      <figure class="pane" data-test="style-current">
        <figcaption dir="auto">{{ current }}</figcaption>
        <StyleSpecimen :look="look" />
      </figure>
    </div>
  </section>
</template>

<style scoped>
.style-stage {
  display: grid;
  gap: 8px;
  min-width: 0;
  container-type: inline-size;
}
.bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
}
.difference {
  margin-right: auto;
  color: var(--muted);
}
.panes {
  display: grid;
  gap: 12px;
  min-width: 0;
}
/* Wie der Vergleich (COMPARE_NARROW_WIDTH, compare-view.ts): erst ab 560 px nebeneinander. */
@container (min-width: 560px) {
  .panes.both {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
.pane {
  display: grid;
  gap: 6px;
  min-width: 0;
  margin: 0;
}
figcaption {
  color: var(--muted);
  font-size: var(--text-s);
}
</style>
