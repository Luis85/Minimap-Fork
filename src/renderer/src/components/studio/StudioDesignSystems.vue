<script setup lang="ts">
/**
 * Der Abschnitt „Designsysteme“ in der Seitenleiste des Studios über den
 * Prototypen (design-systems/05, D13, D14, D31, D36, wie im Clickdummy):
 * einklappbar, je Ordner gemerkt; je Designsystem zwei Zeilen. Ab sieben
 * Einträgen nur Standard, offenes und auffälliges, dazu „Alle anzeigen (n)“.
 * Darunter die `DESIGN.md` des Projekts als „Nicht eingerichtet“. Anlegen,
 * Einrichten, Duplizieren und Löschen bitten den Store um ihren Dialog.
 */
import { computed, ref } from 'vue'
import { menuEntries } from '../../../../shared/commands'
import { designSystemAddCommands, designSystemMenuCommands } from '../../../../shared/studio-menu-commands'
import { api } from '../../app/api'
import { useMessages } from '../../composables/use-i18n'
import { focusMenuOpener } from '../../composables/use-menu-focus'
import { toMenuItems, type MenuItem } from '../../menus/menu-items'
import { useSessionsStore } from '../../stores/sessions'
import { useStudioStore } from '../../stores/studio'
import { useStudioDesignSystemsStore } from '../../stores/studio-design-systems'
import {
  designSystemRows,
  FEW_DESIGN_SYSTEMS,
  visibleDesignSystems,
  type DesignSystemRow
} from '../../studio/design-system-rows'
import AppIcon from '../ui/AppIcon.vue'
import ContextMenu from '../ui/ContextMenu.vue'
import StudioDesignSystemRow from './StudioDesignSystemRow.vue'

const t = useMessages()
const studio = useStudioStore()
const store = useStudioDesignSystemsStore()
const sessions = useSessionsStore()
const showAll = ref(false)

const rows = computed(() => designSystemRows(store.snapshot, studio.prototypes, sessions.sessions ?? []))
const visible = computed(() => visibleDesignSystems(rows.value, { open: studio.selected, showAll: showAll.value }))
/** Der Knopf steht, solange etwas fehlt oder „Alle anzeigen“ gilt und es genug Einträge dafür gibt. */
const toggleAll = computed(() => visible.value.hidden > 0 || (showAll.value && rows.value.length >= FEW_DESIGN_SYSTEMS))
const unset = computed(() => store.snapshot.unset)

const menu = ref<{ id: number; target: string | null; x: number; y: number }>()
let menuCount = 0
let menuOpener: HTMLElement | undefined

function showMenu(target: string | null, x: number, y: number, opener: HTMLElement): void {
  menuOpener = opener
  menu.value = { id: ++menuCount, target, x, y }
}

function showAddMenu(event: MouseEvent): void {
  const button = event.currentTarget as HTMLElement
  const box = button.getBoundingClientRect()
  showMenu(null, box.left, box.bottom + 4, button)
}

function closeMenu(restoreFocus: boolean): void {
  menu.value = undefined
  if (restoreFocus) focusMenuOpener(() => menuOpener)
}

function open(row: DesignSystemRow): void {
  if (row.recordId) studio.open(row.recordId)
}

const menuRow = computed(() => rows.value.find(({ id }) => id === menu.value?.target))
const menuLabel = computed(() =>
  menuRow.value ? t.value.studio.designSystems.menuLabel(menuRow.value.name) : t.value.studio.designSystems.add
)
const menuItems = computed<MenuItem[]>(() => {
  if (menu.value?.target === null) {
    const state = { hasSystems: rows.value.length > 0 }
    return toMenuItems(menuEntries(designSystemAddCommands, t.value, state, api.host.id), {
      'design-system-describe': () => store.requestAdd('describe'),
      'design-system-derive': () => store.requestAdd('derive'),
      'design-system-import': () => store.requestAdd('import'),
      'design-system-duplicate-default': () => {
        const from = rows.value[0]
        if (from) store.requestDuplicate(from.id)
      }
    })
  }
  const row = menuRow.value
  if (!row) return []
  const state = { isDefault: row.isDefault, canOpen: !!row.recordId }
  return toMenuItems(menuEntries(designSystemMenuCommands, t.value, state, api.host.id), {
    'design-system-open': () => open(row),
    'design-system-default': () => void store.makeDefault(row.id),
    'design-system-duplicate': () => store.requestDuplicate(row.id),
    'design-system-delete': () => store.requestDelete(row.id)
  })
})
</script>

<template>
  <div class="heading-row">
    <button
      type="button"
      class="section-toggle"
      data-design-systems-toggle
      :aria-expanded="!store.collapsed"
      :title="t.studio.designSystems.toggle"
      @click="store.collapsed = !store.collapsed"
    >
      <AppIcon :name="store.collapsed ? 'right' : 'down'" />
      <span>{{ t.studio.designSystems.heading }}</span>
      <span v-if="store.collapsed && rows.length" class="collapsed-count">{{ rows.length }}</span>
    </button>
    <button
      type="button"
      class="icon-button add"
      data-design-systems-add
      :aria-label="t.studio.designSystems.add"
      :title="t.studio.designSystems.add"
      :aria-expanded="menu?.target === null"
      @click="showAddMenu"
    >
      <AppIcon name="plus" />
    </button>
  </div>
  <template v-if="!store.collapsed">
    <div v-if="!rows.length" class="empty">
      <button type="button" class="button" data-design-systems-empty @click="showAddMenu">
        {{ t.studio.designSystems.add }}
      </button>
    </div>
    <ul v-else class="side-items" :aria-label="t.studio.designSystems.heading">
      <StudioDesignSystemRow
        v-for="row in visible.rows"
        :key="row.id"
        :row="row"
        :current="!!row.recordId && studio.selected === row.recordId"
        @open="open(row)"
        @menu="(x, y, opener) => showMenu(row.id, x, y, opener)"
      />
    </ul>
    <button
      v-if="toggleAll"
      type="button"
      class="button quiet show-all"
      data-design-systems-all
      @click="showAll = !showAll"
    >
      {{ showAll ? t.studio.designSystems.showLess : t.studio.designSystems.showAll(rows.length) }}
    </button>
    <template v-if="unset.length">
      <h4 class="side-section unset-heading">{{ t.studio.designSystems.unset }}</h4>
      <ul class="side-items" :aria-label="t.studio.designSystems.unset">
        <li
          v-for="file in unset"
          :key="file.path"
          class="unset"
          tabindex="0"
          data-studio-design-unset
          :aria-label="t.studio.designSystems.setUpLabel(file.path)"
          @keydown.enter.prevent="store.requestSetup(file.path)"
        >
          <span class="path" :title="file.path">{{ file.path }}</span>
          <button
            type="button"
            class="button quiet set-up"
            tabindex="-1"
            data-design-systems-setup
            @click="store.requestSetup(file.path)"
          >
            {{ t.studio.designSystems.setUp }}
          </button>
        </li>
      </ul>
    </template>
  </template>
  <ContextMenu
    v-if="menu"
    :key="menu.id"
    :items="menuItems"
    :x="menu.x"
    :y="menu.y"
    :label="menuLabel"
    @close="closeMenu"
  />
</template>

<style scoped>
.heading-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin: 8px 0 4px;
  padding: 0 10px 0 12px;
}

.section-toggle {
  display: inline-flex;
  gap: 4px;
  align-items: center;
  min-height: 24px;
  padding: 0 4px;
  color: var(--muted);
  font: inherit;
  font-size: var(--text-s);
  font-weight: 600;
  background: none;
  border: 0;
  border-radius: var(--radius-s);
  cursor: pointer;
}

.section-toggle:hover {
  color: var(--text);
}

.section-toggle:focus-visible {
  outline: 2px solid var(--accent);
}

.collapsed-count {
  font-weight: 400;
}

.add {
  width: 24px;
  height: 24px;
  min-height: 0;
  padding: 0;
}

.empty {
  display: grid;
  justify-items: start;
  padding: 4px 16px 12px;
}

.show-all {
  margin: -8px 16px 8px;
  padding-inline: 4px;
  color: var(--muted);
}

.unset-heading {
  margin-top: 0;
}

.unset {
  display: flex;
  gap: 6px;
  align-items: center;
  min-width: 0;
  padding: 1px 4px 1px 8px;
  border-radius: var(--radius-s);
}

.unset:hover {
  background: var(--hover);
}

.unset:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: -2px;
}

.path {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  color: var(--muted);
  font-family: var(--mono);
  font-size: var(--text-s);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.set-up {
  flex: none;
  height: 24px;
  min-height: 0;
  padding: 0 6px;
}
</style>
