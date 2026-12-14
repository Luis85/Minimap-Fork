<script setup lang="ts">
/**
 * Eine Liste der Seitenleiste unter einem Bereich mit Seite (app-rahmen/70, Clickdummy
 * Variante D, `placeListRow`): je Eintrag Symbol, Titel und rechts ein Wort oder eine
 * Zahl, bündig auf der Linie bei 16 px. Die Liste ist ein Tabstopp: ↑/↓, Pos1 und Ende
 * wandern, Enter oder ein Klick öffnet. Vorleser hören Titel und Wort. Leer steht, was
 * der Bereich mitgibt (`empty`): meist ein Wort; Workflows behalten den Satz ihrer Seite
 * (app-rahmen/71). Die Zeilen kommen aus `frame/sidebar-lists.ts`.
 *
 * Statt `rows` nimmt sie auch Abschnitte (`groups`) mit Überschrift, etwa „Braucht dich“
 * in der Inbox, und Zeilen mit Einzug (`depth`), etwa Läufe unter ihrem Workflow
 * (app-rahmen/71). Über alle Abschnitte bleibt es ein Tabstopp.
 */
import { computed, ref, useId, useTemplateRef } from 'vue'
import type { SideListGroup, SideListRow } from '../../frame/sidebar-lists'
import { focusNextEntry } from '../../menus/roving-focus'
import AppIcon from '../ui/AppIcon.vue'

const props = defineProps<{
  rows?: readonly SideListRow[]
  groups?: readonly SideListGroup[]
  label: string
  empty: string
  /** Was `aria-current` am offenen Eintrag sagt; die Gliederung der Einstellungen nennt `location` (app-rahmen/75). */
  currentToken?: 'true' | 'location'
}>()
const emit = defineEmits<{ open: [key: string] }>()

const list = useTemplateRef('list')
const id = useId()

/** Die Abschnitte; ohne `groups` ein Abschnitt ohne Überschrift, benannt nach `label`. */
const shown = computed<readonly SideListGroup[]>(() => props.groups ?? [{ key: 'all', rows: [...(props.rows ?? [])] }])
const allRows = computed(() => shown.value.flatMap((group) => group.rows))

/** Die eine Tab-Stelle: zuletzt fokussiert, sonst der offene Eintrag, sonst der erste. */
const focusedKey = ref<string>()
const activeKey = computed(() => {
  const keys = allRows.value.map(({ key }) => key)
  const current = allRows.value.find((row) => row.current)?.key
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
  focusNextEntry(event, items(), item)
}

/** Der Fokus auf die Tab-Stelle der Liste, etwa beim Öffnen der Schublade. */
function focusList(): void {
  list.value?.querySelector<HTMLElement>('li[tabindex="0"]')?.focus()
}

defineExpose({ focusList })
</script>

<template>
  <div ref="list" class="scroller" @keydown="onKeydown" @focusin="rememberFocus">
    <p v-if="!allRows.length" class="side-empty">{{ empty }}</p>
    <template v-for="group in allRows.length ? shown : []" :key="group.key">
      <h3
        v-if="group.heading"
        :id="`${id}-${group.key}`"
        class="side-section"
        :class="group.tone && `status-${group.tone}`"
      >
        {{ group.heading }}
      </h3>
      <ul
        class="side-items"
        :aria-label="group.heading ? undefined : label"
        :aria-labelledby="group.heading ? `${id}-${group.key}` : undefined"
      >
        <li
          v-for="row in group.rows"
          :key="row.key"
          class="row side-row"
          :class="{ current: row.current }"
          :style="row.depth ? { '--depth': row.depth } : undefined"
          :tabindex="row.key === activeKey ? 0 : -1"
          :data-key="row.key"
          :aria-label="spoken(row)"
          :aria-current="row.current ? (currentToken ?? 'true') : undefined"
          @click="emit('open', row.key)"
        >
          <AppIcon v-if="row.icon" :name="row.icon" class="small" />
          <span class="title">{{ row.title }}</span>
          <span v-if="row.meta" class="meta" :class="row.tone && `status-${row.tone}`">{{ row.meta }}</span>
        </li>
      </ul>
    </template>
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

/* Die Überschrift eines Abschnitts als Statuswort, etwa „Braucht dich“ in Amber. */
.side-section.status-needs-you {
  color: var(--status-color);
}

/* Das Statuswort in seiner Farbe (`sessions/status.css`), immer mit Wort. */
.meta.status-needs-you,
.meta.status-running,
.meta.status-free {
  color: var(--status-color);
  font-weight: 600;
}
</style>
