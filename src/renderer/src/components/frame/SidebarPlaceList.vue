<script setup lang="ts">
/**
 * Eine Liste der Seitenleiste unter einem Bereich mit Seite (app-rahmen/70, Clickdummy
 * Variante D, `placeListRow`): je Eintrag Symbol, Titel und rechts ein Wort oder eine
 * Zahl, bündig auf der Linie bei 16 px. Die Liste ist ein Tabstopp: ↑/↓, Pos1 und Ende
 * wandern, Enter oder ein Klick öffnet. Vorleser hören Titel und Wort. Leer steht nur
 * ein Wort, kein Hinweissatz. Die Zeilen kommen aus `frame/sidebar-lists.ts`.
 */
import { computed, ref, useTemplateRef } from 'vue'
import type { SideListRow } from '../../frame/sidebar-lists'
import { nextEntryIndex } from '../../start/start-page'
import AppIcon from '../ui/AppIcon.vue'

const props = defineProps<{ rows: readonly SideListRow[]; label: string; empty: string }>()
const emit = defineEmits<{ open: [key: string] }>()

const list = useTemplateRef('list')

/** Die eine Tab-Stelle: zuletzt fokussiert, sonst der offene Eintrag, sonst der erste. */
const focusedKey = ref<string>()
const activeKey = computed(() => {
  const keys = props.rows.map(({ key }) => key)
  const current = props.rows.find((row) => row.current)?.key
  return [focusedKey.value, current].find((key) => key !== undefined && keys.includes(key)) ?? keys[0]
})

const spoken = (row: SideListRow): string => [row.title, row.spokenMeta ?? row.meta].filter(Boolean).join(', ')

const items = (): HTMLElement[] => [...(list.value?.querySelectorAll<HTMLElement>('li[data-key]') ?? [])]

function rememberFocus(event: FocusEvent): void {
  const key = (event.target as HTMLElement).closest<HTMLElement>('li[data-key]')?.dataset['key']
  if (key !== undefined) focusedKey.value = key
}

function onKeydown(event: KeyboardEvent): void {
  const item = event.target as HTMLElement
  if (!item.matches('li[data-key]') || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
  if (event.key === 'Enter') {
    event.preventDefault()
    emit('open', item.dataset['key']!)
    return
  }
  const all = items()
  const to = nextEntryIndex(event.key, all.indexOf(item), all.length)
  if (to === undefined) return
  event.preventDefault()
  all[to]?.focus()
}

/** Der Fokus auf die Tab-Stelle der Liste, etwa beim Öffnen der Schublade. */
function focusList(): void {
  list.value?.querySelector<HTMLElement>('li[tabindex="0"]')?.focus()
}

defineExpose({ focusList })
</script>

<template>
  <div class="scroller">
    <p v-if="!rows.length" class="side-empty">{{ empty }}</p>
    <ul v-else ref="list" class="side-items" :aria-label="label" @keydown="onKeydown" @focusin="rememberFocus">
      <li
        v-for="row in rows"
        :key="row.key"
        class="row side-row"
        :class="{ current: row.current }"
        :tabindex="row.key === activeKey ? 0 : -1"
        :data-key="row.key"
        :aria-label="spoken(row)"
        :aria-current="row.current ? 'true' : undefined"
        @click="emit('open', row.key)"
      >
        <AppIcon v-if="row.icon" :name="row.icon" class="small" />
        <span class="title">{{ row.title }}</span>
        <span v-if="row.meta" class="meta" :class="row.tone && `status-${row.tone}`">{{ row.meta }}</span>
      </li>
    </ul>
  </div>
</template>

<style scoped>
.scroller {
  flex: 1;
  min-height: 0;
  overflow: auto;
}

/* Wie die anderen leeren Listen der Seitenleiste: ein Wort auf der Linie bei 16 px. */
.side-empty {
  margin: 0;
  padding: 18px 16px;
  color: var(--muted);
  font-size: var(--text-m);
}

/* Darstellung der Zeile: gemeinsame Regel in styles/components.css; Text bei 16 px. */
.row {
  --depth: 0;
  height: 30px;
}

.row :deep(.ui-icon) {
  flex: none;
  color: var(--muted);
}

.title {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
}

.meta {
  flex: none;
  color: var(--muted);
  font-size: var(--text-s);
}

/* Das Statuswort in seiner Farbe (`sessions/status.css`), immer mit Wort. */
.meta.status-needs-you,
.meta.status-running,
.meta.status-free {
  color: var(--status-color);
  font-weight: 600;
}
</style>
