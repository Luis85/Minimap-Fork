<script setup lang="ts">
/**
 * „Filter aktiv: …“ unter der Kopfzeile von Sessions (app-rahmen/72, Clickdummy
 * `filterLine`, `fitChip`): die gesetzten Werte in der Reihenfolge des Menüs, so viele, wie
 * ganz hineinpassen, der Rest als „+n“; der volle Text steht im Namen. Der Chip öffnet das
 * Menü „Filtern“, das Kreuz löscht alle Filter und gibt den Fokus an den Knopf „Filtern“.
 */
import { computed, nextTick, onBeforeUnmount, onMounted, ref, useTemplateRef, watch } from 'vue'
import { useMessages } from '../../composables/use-i18n'
import { useDomEvent } from '../../composables/use-dom-event'
import { activeFilterWords, fittedCount } from '../../sessions/session-filter-menu'
import { useSessionFilters } from '../../stores/session-filters'
import AppIcon from '../ui/AppIcon.vue'

const filters = useSessionFilters()
const t = useMessages()
const words = computed(() => t.value.providerSettings)
const values = computed(() => activeFilterWords(filters.selection, t.value))
const text = (shown: number): string => `${words.value.filtered}: ${values.value.slice(0, shown).join(', ')}`
const full = computed(() => text(values.value.length))

const line = useTemplateRef('line')
const visible = useTemplateRef('visible')
/** Wie viele Werte der Chip zeigt. */
const shown = ref(Number.POSITIVE_INFINITY)
const more = computed(() => Math.max(0, values.value.length - shown.value))

/** Misst, wie viele Werte ganz hineinpassen (von allen abwärts, mindestens einer). */
async function fit(): Promise<void> {
  shown.value = Number.POSITIVE_INFINITY
  await nextTick()
  const span = visible.value
  if (!span) return
  shown.value = fittedCount(values.value.length, (count) => {
    span.textContent = text(count)
    return span.scrollWidth <= span.clientWidth
  })
}

let observer: ResizeObserver | undefined
watch(values, () => void fit())
onMounted(() => {
  void fit()
  if (typeof ResizeObserver === 'undefined' || !line.value) return
  observer = new ResizeObserver(() => void fit())
  observer.observe(line.value)
})
onBeforeUnmount(() => observer?.disconnect())
useDomEvent('window', 'resize', () => void fit())

async function clearAll(): Promise<void> {
  filters.clear()
  await nextTick()
  document.querySelector<HTMLElement>('#sidebar-panel-sessions [data-action="filter"]')?.focus()
}
</script>

<template>
  <div ref="line" class="filter-line">
    <button
      type="button"
      class="chip-button"
      aria-haspopup="menu"
      :aria-expanded="filters.menuOpen"
      :aria-label="full"
      :title="full"
      @click="filters.menuOpen = true"
    >
      <span ref="visible" class="chip-text">{{ text(shown) }}</span>
      <span v-if="more" class="chip-more">+{{ more }}</span>
    </button>
    <button
      type="button"
      class="icon-button"
      data-action="clear-filters"
      :aria-label="words.clear"
      :title="words.clear"
      @click="clearAll"
    >
      <AppIcon name="close" />
    </button>
  </div>
</template>

<style scoped>
/* Auf der Linie bei 16 px wie Kopfzeile und Baum (Entscheidung 6). */
.filter-line {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  gap: 2px;
  min-width: 0;
  margin: -2px 0 6px;
  padding: 0 8px 0 16px;
}

.chip-text {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* „+n“ bleibt stehen, wenn die Werte gekürzt werden. */
.chip-more {
  flex: none;
  margin-left: 4px;
}

.icon-button {
  width: 22px;
  height: 22px;
}

.icon-button :deep(.ui-icon) {
  width: 14px;
  height: 14px;
}
</style>
