<script setup lang="ts">
/**
 * Rahmen des Clickdummys Designsysteme (D1–D24): linke Seitenleiste des Studios, Tabs mit Seite und Spalte,
 * rechte Seitenleiste mit der Session. Der Rahmen bildet die App nach; neu sind die Teile daneben
 * (DesignSystemSection, DesignSystemBar, DesignSystemColumn, Dialoge, IdeaStep).
 */
import { computed, onBeforeUnmount, onMounted, provide, ref, watch } from 'vue'
import { useClickdummy } from '@clickdummy/kit'
import StudioPrototypeRow from '@src/renderer/src/components/studio/StudioPrototypeRow.vue'
import AppIcon from '@src/renderer/src/components/ui/AppIcon.vue'
import { useMessages } from '@src/renderer/src/composables/use-i18n'
import { sessionStatusWord } from '@src/renderer/src/sessions/status'
import type { StudioRow } from '@src/renderer/src/studio/studio-rows'
import DesignSystemBar from './DesignSystemBar.vue'
import DesignSystemColumn from './DesignSystemColumn.vue'
import DesignSystemDialogs from './DesignSystemDialogs.vue'
import DesignSystemSection from './DesignSystemSection.vue'
import GuestPage from './GuestPage.vue'
import IdeaStep from './IdeaStep.vue'
import SessionPane from './SessionPane.vue'
import { createModel, modelKey, type FakePrototype } from './model'
import { texts } from './texte'

const bench = useClickdummy()
const app = useMessages()
const t = texts(bench.language)
const model = createModel(
  {
    load: bench.load,
    invalid: bench.isOn('ungueltig'),
    worktree: bench.isOn('worktree'),
    long: bench.isOn('lang'),
    empty: bench.isOn('leer'),
    tooLarge: bench.isOn('zugross'),
    linkedRoot: bench.isOn('verknuepft')
  },
  (entry) => bench.record(entry)
)
provide(modelKey, { model, t })
const s = model.state

// Breiten wie N6: breit Seite, Spalte und Session; mittel teilen sich Spalte und Session die rechte Leiste;
// schmal klappt die linke Seitenleiste ein.
const width = ref(window.innerWidth)
const resize = () => (width.value = window.innerWidth)
onMounted(() => window.addEventListener('resize', resize))
onBeforeUnmount(() => window.removeEventListener('resize', resize))
const compact = computed(() => width.value < 1500)
const narrow = computed(() => width.value < 1240)
const leftOpen = ref(false)
const showLeft = computed(() => !narrow.value || leftOpen.value)

const activeSystem = computed(() => model.system(s.active))
const activePrototype = computed(() => model.prototype(s.active))
const rightTab = ref<'chat' | 'notes' | 'prototypes'>('chat')

function row(p: FakePrototype): StudioRow {
  return {
    id: p.id,
    name: p.name,
    source: p.source,
    session: p.session?.title ?? app.value.studio.noSession,
    status: p.session?.status,
    statusWord: p.session ? sessionStatusWord(p.session.status) : undefined,
    openNotes: p.openNotes ? app.value.studio.openNotes(p.openNotes) : '',
    readOnly: false,
    hasSession: !!p.session
  }
}

function openColumn(tab: 'notes' | 'prototypes'): void {
  rightTab.value = tab
  s.column = tab
}

function tabLabel(id: string): string {
  return model.system(id)?.name ?? model.prototype(id)?.name ?? id
}

function apply(state: string): void {
  s.dialog = null
  s.ideaOpen = false
  if (s.systems.length === 0) return
  const open = (id: string) => model.open(id)
  if (state === 'start' || state === 'loeschen') open('ds-portal')
  if (state === 'notizen') {
    open('ds-portal')
    s.column = 'notes'
  } else s.column = 'prototypes'
  rightTab.value = state === 'start' ? 'prototypes' : state === 'notizen' ? 'notes' : 'chat'
  if (narrow.value) leftOpen.value = ['beschreibung', 'ableiten', 'importieren', 'einrichten', 'idee'].includes(state)
  if (state === 'geaendert' || state === 'tokens' || state === 'ohne' || state === 'waehlen') {
    open('ds-portal')
    open({ geaendert: 'pr-rechnungen', tokens: 'pr-dashboard', ohne: 'pr-alt', waehlen: 'pr-alt' }[state])
  }
  if (state === 'beschreibung') s.dialog = { kind: 'describe' }
  if (state === 'ableiten') s.dialog = { kind: 'derive' }
  if (state === 'importieren') s.dialog = { kind: 'import' }
  if (state === 'duplizieren') s.dialog = { kind: 'duplicate', from: 'ds-portal' }
  if (state === 'einrichten') s.dialog = { kind: 'link', file: s.unset[0] ?? 'DESIGN.md' }
  if (state === 'idee') s.ideaOpen = true
  if (state === 'loeschen') s.dialog = { kind: 'delete', id: 'ds-marketing' }
  if (state === 'waehlen') s.dialog = { kind: 'choose', prototype: 'pr-alt' }
}
watch(bench.state, apply, { immediate: true })
</script>

<template>
  <div class="studio-frame" :class="{ compact, narrow }">
    <aside v-if="showLeft" class="left">
      <header class="area-heading">
        <h2>{{ app.browser.heading }}</h2>
      </header>
      <IdeaStep v-if="s.ideaOpen" />
      <div v-else class="scroller">
        <DesignSystemSection />
        <h3 class="side-section">{{ app.studio.heading }}</h3>
        <ul class="side-items" :aria-label="t.prototypes">
          <StudioPrototypeRow
            v-for="p in s.prototypes"
            :key="p.id"
            :row="row(p)"
            :current="s.active === p.id"
            @open="model.open(p.id)"
            @menu="s.dialog = { kind: 'choose', prototype: p.id }"
          />
        </ul>
        <div class="entries">
          <button type="button" class="button" data-idea-open @click="s.ideaOpen = true">
            {{ app.studio.ideas.heading }}
          </button>
        </div>
      </div>
    </aside>

    <section class="main">
      <div class="tabbar" role="tablist">
        <button
          v-if="narrow"
          type="button"
          class="icon-button"
          :aria-label="t.heading"
          :aria-pressed="leftOpen"
          @click="leftOpen = !leftOpen"
        >
          <AppIcon name="panel" />
        </button>
        <div
          v-for="id in s.tabs"
          :key="id"
          class="tab"
          role="tab"
          :aria-selected="s.active === id"
          :class="{ active: s.active === id }"
          @click="model.open(id)"
        >
          <AppIcon :name="model.system(id) ? 'layers' : 'studio'" />
          <span class="tab-label">{{ tabLabel(id) }}</span>
          <button type="button" class="icon-button close" :aria-label="app.sessionDialogs.closeDialog" @click.stop="model.closeTab(id)">
            <AppIcon name="close" />
          </button>
        </div>
      </div>
      <template v-if="activeSystem || activePrototype">
        <DesignSystemBar />
        <div class="body">
          <GuestPage class="page" />
          <DesignSystemColumn v-if="!compact" class="column" />
        </div>
      </template>
      <div v-else class="stage-state">
        <p>{{ app.browser.empty.title }}</p>
      </div>
    </section>

    <aside v-if="activeSystem || activePrototype" class="right">
      <div v-if="compact" class="right-tabs">
        <div class="segmented" role="tablist" :aria-label="app.studio.notes.tabs">
          <button type="button" role="tab" :aria-selected="rightTab === 'chat'" @click="rightTab = 'chat'">
            {{ app.studio.notes.chat }}
          </button>
          <button type="button" role="tab" :aria-selected="rightTab === 'notes'" @click="openColumn('notes')">
            {{ t.column.notes(activeSystem ? activeSystem.notes.length : (activePrototype?.openNotes ?? 0)) }}
          </button>
          <button
            v-if="activeSystem"
            type="button"
            role="tab"
            :aria-selected="rightTab === 'prototypes'"
            @click="openColumn('prototypes')"
          >
            {{ t.column.prototypes(model.linked(activeSystem.id).length) }}
          </button>
        </div>
      </div>
      <DesignSystemColumn v-if="compact && rightTab !== 'chat'" class="column in-sidebar" :tabs="false" />
      <SessionPane v-else />
    </aside>

    <DesignSystemDialogs />
  </div>
</template>

<style scoped>
.studio-frame {
  display: flex;
  height: 100vh;
  min-width: 0;
  background: var(--base);
}

.left {
  display: flex;
  flex: none;
  flex-direction: column;
  width: 252px;
  min-height: 0;
  background: var(--sidebar);
  border-right: 1px solid var(--line);
}

.narrow .left {
  position: absolute;
  inset: 0 auto 0 0;
  z-index: 2;
}

.area-heading {
  display: flex;
  align-items: center;
  min-height: 40px;
  padding: 0 12px 0 16px;
}

.area-heading h2 {
  margin: 0;
  font-size: var(--text-m);
  font-weight: 600;
}

.scroller {
  flex: 1;
  min-height: 0;
  overflow: auto;
}

.entries {
  display: flex;
  margin: 0 12px 12px;
}

.entries .button {
  flex: auto;
}

.main {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
}

.tabbar {
  display: flex;
  flex: none;
  gap: 2px;
  align-items: center;
  min-height: 36px;
  padding: 0 6px;
  overflow-x: auto;
  border-bottom: 1px solid var(--line);
}

.tab {
  display: flex;
  flex: 0 1 200px;
  gap: 6px;
  align-items: center;
  min-width: 0;
  height: 28px;
  padding: 0 4px 0 8px;
  color: var(--muted);
  border-radius: var(--radius-s);
  cursor: pointer;
}

.tab:hover {
  background: var(--hover);
}

.tab.active {
  color: var(--text);
  background: var(--selected);
}

.tab-label {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.tab .close {
  width: 22px;
  height: 22px;
  min-height: 0;
  padding: 0;
}

.body {
  display: flex;
  flex: 1;
  min-width: 0;
  min-height: 0;
}

.page {
  flex: 1;
  min-width: 0;
}

.column {
  flex: none;
  width: 300px;
  border-left: 1px solid var(--line);
}

.column.in-sidebar {
  flex: 1;
  width: auto;
  border-left: 0;
}

.stage-state {
  display: grid;
  flex: 1;
  place-items: center;
  color: var(--muted);
}

.right {
  display: flex;
  flex: none;
  flex-direction: column;
  width: 360px;
  min-height: 0;
  background: var(--sidebar);
  border-left: 1px solid var(--line);
}

.narrow .right {
  width: 300px;
}

.right-tabs {
  flex: none;
  padding: 6px 8px;
  border-bottom: 1px solid var(--line);
}

.right-tabs .segmented {
  display: flex;
}

.right-tabs .segmented button {
  flex: auto;
  min-width: 0;
  padding-inline: 8px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
