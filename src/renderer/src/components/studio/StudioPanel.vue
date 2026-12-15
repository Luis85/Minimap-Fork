<script setup lang="ts">
/**
 * Der Reiter „Studio“ der Seitenleiste (design-studio/08, Q7, Q8, Q17, wie im
 * Clickdummy): oben „Prototypen“ mit +, darunter die Prototypen, darunter
 * „Nicht eingerichtet“ mit den Clickdummies ohne Prototyp. Fehlerhafte Dateien
 * stehen mit ihrem Grund am Ende; sie halten die anderen nicht auf.
 * Ein Klick wählt (`studio.open`), ein Clickdummy wird dabei erst zum Prototyp.
 */
import { computed, nextTick, ref, useTemplateRef, watch } from 'vue'
import { menuEntries } from '../../../../shared/commands'
import { studioAddCommands, studioMenuCommands } from '../../../../shared/studio-menu-commands'
import { api } from '../../app/api'
import { useMessages } from '../../composables/use-i18n'
import { focusMenuOpener } from '../../composables/use-menu-focus'
import { toMenuItems, type MenuItem } from '../../menus/menu-items'
import { useSessionsStore } from '../../stores/sessions'
import { useStudioIdeasStore } from '../../stores/studio-ideas'
import StudioIdeas from './StudioIdeas.vue'
import { useStudioStore } from '../../stores/studio'
import { studioRow } from '../../studio/studio-rows'
import AppIcon from '../ui/AppIcon.vue'
import ContextMenu from '../ui/ContextMenu.vue'
import StudioPrototypeRow from './StudioPrototypeRow.vue'

const t = useMessages()
const studio = useStudioStore()
const ideas = useStudioIdeasStore()
const sessions = useSessionsStore()
const list = useTemplateRef('list')

const rows = computed(() => studio.prototypes.map((entry) => studioRow(entry, sessions.sessions ?? [])))
const unset = computed(() => studio.snapshot.unset)
const problems = computed(() => studio.snapshot.problems)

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

const menuRow = computed(() => rows.value.find(({ id }) => id === menu.value?.target))
const menuLabel = computed(() =>
  menuRow.value ? t.value.studio.menu.label(menuRow.value.name) : t.value.studio.menu.plusLabel
)
const menuItems = computed<MenuItem[]>(() => {
  if (menu.value?.target === null) {
    return toMenuItems(menuEntries(studioAddCommands, t.value, undefined, api.host.id), {
      'studio-add-dev-url': () => studio.showDevUrl(),
      'studio-create': () => void studio.createWithSession()
    })
  }
  const row = menuRow.value
  if (!row) return []
  const { id } = row
  return toMenuItems(
    menuEntries(studioMenuCommands, t.value, { editable: !row.readOnly, hasSession: row.hasSession }, api.host.id),
    {
      'studio-open': () => studio.open(id),
      'studio-assign': () => studio.showAssign(id),
      'studio-new-session': () => studio.newSessionFor(id),
      'studio-remove': () => void studio.remove(id)
    }
  )
})

/** Der Fokus in die Liste, etwa beim Wechsel auf den Reiter. */
function focusList(): void {
  const target =
    list.value?.querySelector<HTMLElement>('[data-studio-prototype][aria-current="true"]') ??
    list.value?.querySelector<HTMLElement>('[data-studio-prototype], [data-studio-unset]')
  target?.focus()
}

/** Pfeiltasten wandern durch Prototypen und nicht eingerichtete Clickdummies. */
function onKeydown(event: KeyboardEvent): void {
  if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return
  const items = [...(list.value?.querySelectorAll<HTMLElement>('[data-studio-prototype], [data-studio-unset]') ?? [])]
  const at = items.indexOf(document.activeElement as HTMLElement)
  if (at < 0) return
  event.preventDefault()
  items[Math.min(items.length - 1, Math.max(0, at + (event.key === 'ArrowDown' ? 1 : -1)))]?.focus()
}

// „Prototyp öffnen“ auf der leeren Studio-Seite (design-studio/16): erst aufklappen, dann der Fokus.
watch(
  () => studio.listRequests,
  () => void nextTick(focusList)
)

defineExpose({ focusList })
</script>

<template>
  <div class="studio-panel">
    <StudioIdeas v-if="ideas.visible" />
    <template v-else>
      <button type="button" class="button idea-entry" data-idea-open @click="ideas.show()">
        {{ ideas.pending ? t.studio.ideas.running : t.studio.ideas.heading }}
      </button>
      <div class="head">
        <h2 class="heading">{{ t.studio.heading }}</h2>
        <button
          type="button"
          class="icon-button square"
          :aria-label="t.studio.add"
          :title="t.studio.add"
          aria-haspopup="menu"
          @click="showAddMenu"
        >
          <AppIcon name="plus" />
        </button>
      </div>
      <div ref="list" class="scroller" @keydown="onKeydown">
        <div v-for="[key, job] in studio.repairs" :key="key" class="problem" role="status">
          <p>{{ t.studio.start.pending }} {{ job.session }}</p>
          <button
            type="button"
            class="button"
            :disabled="studio.linking.has(key)"
            data-retry-assignment
            @click="studio.retryLink(key)"
          >
            {{ t.studio.start.retry }}
          </button>
        </div>
        <p v-if="!rows.length && !unset.length" class="empty">{{ t.studio.empty }}</p>
        <ul v-if="rows.length" class="side-items" :aria-label="t.studio.heading">
          <StudioPrototypeRow
            v-for="row in rows"
            :key="row.id"
            :row="row"
            :current="studio.selected === row.id"
            @open="studio.open(row.id)"
            @menu="(x, y, opener) => showMenu(row.id, x, y, opener)"
          />
        </ul>
        <template v-if="unset.length">
          <h3 id="studio-unset" class="side-section">{{ t.studio.unset(unset.length) }}</h3>
          <ul class="side-items" aria-labelledby="studio-unset">
            <li
              v-for="clickdummy in unset"
              :key="clickdummy.path"
              class="unset"
              tabindex="0"
              data-studio-unset
              @click="studio.openUnset(clickdummy)"
              @keydown.enter.prevent="studio.openUnset(clickdummy)"
            >
              <span class="name">{{ clickdummy.area }} · {{ clickdummy.topic }}</span>
              <span class="path" :title="clickdummy.path">{{ clickdummy.path }}</span>
            </li>
          </ul>
        </template>
        <template v-if="problems.length">
          <h3 id="studio-problems" class="side-section">{{ t.studio.problems(problems.length) }}</h3>
          <ul class="side-items" aria-labelledby="studio-problems">
            <li v-for="problem in problems" :key="problem.file" class="problem">
              <span class="path" :title="problem.file">{{ problem.file }}</span>
              <span class="reason">{{ t.studio.problem[problem.reason] }}</span>
            </li>
          </ul>
        </template>
      </div>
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
  </div>
</template>

<style scoped>
.studio-panel {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-height: 0;
}

.idea-entry {
  margin: 4px 12px 12px;
}
.head {
  display: flex;
  flex-shrink: 0;
  gap: 6px;
  align-items: center;
  padding: 0 12px 6px 20px;
}

.heading {
  flex: 1;
  margin: 0;
  color: var(--muted);
  font-size: var(--text-s);
  font-weight: 600;
}

.scroller {
  flex: 1;
  min-height: 0;
  overflow: auto;
}

.empty {
  margin: 0;
  padding: 24px;
  color: var(--muted);
  text-align: center;
}

.unset,
.problem {
  display: grid;
  gap: 1px;
  min-width: 0;
  padding: 6px 8px;
  border-radius: var(--radius-s);
}

.unset {
  cursor: pointer;
}

.unset:hover {
  background: var(--hover);
}

.unset:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: -2px;
}

.name {
  overflow: hidden;
  font-size: var(--text-m);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.path,
.reason {
  overflow: hidden;
  color: var(--muted);
  font-size: var(--text-s);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.path {
  font-family: var(--mono);
}

.reason {
  color: var(--red);
}
</style>
