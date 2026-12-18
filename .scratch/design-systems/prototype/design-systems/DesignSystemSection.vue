<script setup lang="ts">
/**
 * Abschnitt „Designsysteme“ in der linken Seitenleiste des Studios (D13, D14): je Designsystem Name, „Standard“,
 * Zahl verknüpfter Prototypen, „Tokens ungültig“ und „Im Worktree geändert“; darunter vorhandene DESIGN.md als
 * „Nicht eingerichtet“. Das Plus bietet die vier Wege aus D8, das Menü je Eintrag Standard, Duplizieren, Löschen.
 */
import { computed, ref } from 'vue'
import AppIcon from '@src/renderer/src/components/ui/AppIcon.vue'
import ContextMenu from '@src/renderer/src/components/ui/ContextMenu.vue'
import type { MenuItem } from '@src/renderer/src/menus/menu-items'
import { useModel } from './model'

const { model, t } = useModel()
const s = model.state
const menu = ref<{ id: number; target: string | null; x: number; y: number }>()
let count = 0

function showMenu(target: string | null, event: MouseEvent): void {
  const box = (event.currentTarget as HTMLElement).getBoundingClientRect()
  menu.value = { id: ++count, target, x: event.type === 'contextmenu' ? event.clientX : box.left, y: event.type === 'contextmenu' ? event.clientY : box.bottom + 4 }
}

const items = computed<MenuItem[]>(() => {
  const target = menu.value?.target
  if (target === null) {
    return [
      { id: 'ds-describe', label: t.create.describe, run: () => (s.dialog = { kind: 'describe' }) },
      { id: 'ds-derive', label: t.create.derive, run: () => (s.dialog = { kind: 'derive' }) },
      { id: 'ds-import', label: t.create.import, run: () => (s.dialog = { kind: 'import' }), separated: true },
      {
        id: 'ds-duplicate',
        label: t.create.duplicate,
        run: () => (s.dialog = { kind: 'duplicate', from: s.defaultId ?? s.systems[0]?.id ?? '' }),
        disabled: !s.systems.length
      }
    ]
  }
  const id = target ?? ''
  const isDefault = s.defaultId === id
  return [
    { id: 'ds-open', label: t.menu.open, run: () => model.open(id) },
    { id: 'ds-default', label: t.menu.makeDefault, run: () => model.makeDefault(id), disabled: isDefault },
    { id: 'ds-dup', label: t.menu.duplicate, run: () => (s.dialog = { kind: 'duplicate', from: id }) },
    {
      id: 'ds-remove',
      label: t.menu.remove,
      run: () => (s.dialog = { kind: 'delete', id }),
      disabled: isDefault,
      title: isDefault ? t.menu.defaultLocked : undefined,
      danger: true,
      separated: true
    }
  ]
})
const menuLabel = computed(() => {
  const target = menu.value?.target
  return target ? t.menuLabel(model.system(target)?.name ?? '') : t.add
})
</script>

<template>
  <div class="heading-row">
    <h3 class="side-section">{{ t.heading }}</h3>
    <button
      type="button"
      class="icon-button add"
      :aria-label="t.add"
      :title="t.add"
      :aria-expanded="menu?.target === null"
      @click="showMenu(null, $event)"
    >
      <AppIcon name="plus" />
    </button>
  </div>
  <p v-if="!s.systems.length && !s.unset.length" class="empty">{{ t.empty }}</p>
  <ul class="side-items" :aria-label="t.heading">
    <li
      v-for="system in s.systems"
      :key="system.id"
      class="system"
      :class="{ current: s.active === system.id }"
      tabindex="0"
      :aria-current="s.active === system.id || undefined"
      @click="model.open(system.id)"
      @keydown.enter="model.open(system.id)"
      @contextmenu.prevent="showMenu(system.id, $event)"
    >
      <span class="name" :title="system.name">{{ system.name }}</span>
      <span v-if="s.defaultId === system.id" class="default">{{ t.isDefault }}</span>
      <button
        type="button"
        class="icon-button more"
        tabindex="-1"
        :aria-label="t.menuLabel(system.name)"
        @click.stop="showMenu(system.id, $event)"
      >
        <AppIcon name="more" />
      </button>
      <span class="line">
        <span>{{ t.linkedCount(model.linked(system.id).length) }}</span>
        <span v-if="system.linkedFile" class="flag">{{ t.linkedFile }}</span>
        <span v-if="!system.valid" class="flag problem">{{ t.invalid }}</span>
        <span v-if="system.inWorktree" class="flag">{{ t.inWorktree }}</span>
      </span>
    </li>
  </ul>
  <template v-if="s.unset.length">
    <h4 class="side-section unset-heading">{{ t.unset }}</h4>
    <ul class="side-items">
      <li
        v-for="file in s.unset"
        :key="file"
        class="system unset"
        tabindex="0"
        data-studio-unset
        @click="s.dialog = { kind: 'link', file }"
        @keydown.enter="s.dialog = { kind: 'link', file }"
      >
        <span class="path" :title="file">{{ file }}</span>
      </li>
    </ul>
  </template>
  <ContextMenu
    v-if="menu"
    :key="menu.id"
    :items="items"
    :x="menu.x"
    :y="menu.y"
    :label="menuLabel"
    @close="menu = undefined"
  />
</template>

<style scoped>
.heading-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 4px;
  padding-right: 10px;
}

.heading-row .side-section {
  margin: 0;
}

.add {
  width: 24px;
  height: 24px;
  min-height: 0;
  padding: 0;
}

.empty {
  margin: 0;
  padding: 12px 16px;
  color: var(--muted);
}

.system {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto auto;
  gap: 1px 6px;
  align-items: center;
  min-width: 0;
  padding: 6px 8px;
  border-radius: var(--radius-s);
  cursor: pointer;
}

.system:hover {
  background: var(--hover);
}

.system.current {
  background: var(--selected);
}

.system:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: -2px;
}

.name {
  overflow: hidden;
  font-size: var(--text-m);
  font-weight: 600;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.default {
  color: var(--accent);
  font-size: var(--text-s);
}

.more {
  grid-column: 3;
  width: 22px;
  height: 22px;
  min-height: 0;
  margin-block: -2px;
  padding: 0;
  opacity: 0;
}

.system:hover .more,
.system:focus-within .more,
.system.current .more {
  opacity: 1;
}

.line {
  grid-column: 1 / -1;
  display: flex;
  flex-wrap: wrap;
  gap: 2px 8px;
  min-width: 0;
  color: var(--muted);
  font-size: var(--text-s);
}

.flag.problem {
  color: var(--red);
}

.unset-heading {
  margin-top: 4px;
  font-weight: 400;
}

.path {
  grid-column: 1 / -1;
  overflow: hidden;
  color: var(--muted);
  font-family: var(--mono);
  font-size: var(--text-s);
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
