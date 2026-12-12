<script setup lang="ts">
import { computed, onBeforeUnmount } from 'vue'
import { commandKeys } from '../../../../shared/commands'
import { ariaKeys, keyLabel } from '../../../../shared/command-keys'
import { api } from '../../app/api'
import { useKeys } from '../../composables/use-keys'
import { useDrawerStore } from '../../stores/drawer'
import { useDocumentFocusStore } from '../../stores/document-focus'
import { appShortcut as shortcut } from '../../app/shortcut'
import type { PaneId } from '../../../../shared/pane'
import { useMessages } from '../../composables/use-i18n'
import { usePaneHandle } from '../../composables/use-pane-handle'
import PaneMenu from '../frame/PaneMenu.vue'
import MaximizeButton from '../frame/MaximizeButton.vue'
import PaneCloseButton from '../frame/PaneCloseButton.vue'
import FileGlyph from '../explorer/FileGlyph.vue'
import SplitSessionButton from '../sessions/SplitSessionButton.vue'
import FilePaneMenu from './FilePaneMenu.vue'

/**
 * Die Kopfzeile der Vorschau (`FilePreview.vue`): Name, Pfad, Darstellung oder Quelltext und die Knöpfe des Feldes.
 * Rahmen und Name wie in der Worktree-Kopie eines Tickets (`preview-bar`, `preview-name` in styles/components.css).
 */
const props = defineProps<{
  path: string
  pane: PaneId
  /** Der Dateiname, wie die Datei heißt, und wie er sichtbar ist. */
  name: string
  label: string
  pathLabel: string
  dirty: boolean
  markdown: boolean
  saving: boolean
  editable: boolean
  /** Der Wechsel zwischen Darstellung und Quelltext ist zu sehen. */
  modeSwitch: boolean
  split: boolean
  active: boolean
  sharedToolbar?: boolean
}>()
const emit = defineEmits<{ leave: [how: 'back' | 'close'] }>()
/** Bei Markdown und HTML: der Quelltext statt der Darstellung. */
const showSource = defineModel<boolean>('showSource', { required: true })

const handle = usePaneHandle(() => props.pane)
const t = useMessages()
const focus = useDocumentFocusStore()
const drawer = useDrawerStore()
const focused = computed(() => focus.pane === props.pane)
const keys = commandKeys(api.host.id, 'document-focus')

function toggleFocus(): void {
  if (focused.value) focus.exit()
  else focus.enter(props.pane)
}

useKeys({
  'document-focus': () => {
    if (!props.markdown || !props.active || drawer.visible || drawer.rightDrawerVisible) return false
    toggleFocus()
    return true
  }
})

onBeforeUnmount(() => {
  if (focused.value) focus.exit(false)
})
</script>

<template>
  <header class="bar preview-bar" :class="{ 'active-pane': split && active, 'document-bar': markdown }" v-bind="handle">
    <div class="identity">
      <button
        v-if="!sharedToolbar"
        type="button"
        class="button back"
        :title="shortcut.titled(t.files.preview.backTitle, 'go-backToGrid')"
        @click="emit('leave', 'back')"
      >
        {{ t.files.preview.back }}
      </button>
      <div class="file-label">
        <h1 class="name preview-name" :title="label">
          <FileGlyph :name="name" /><bdi>{{ label }}</bdi
          ><span
            v-if="dirty"
            class="dirty"
            role="img"
            :aria-label="t.files.editing.unsavedMark"
            :title="t.files.editing.unsavedMark"
            >*</span
          >
        </h1>
        <p class="path-line">
          <span v-if="markdown && editable" role="status" :class="{ unsaved: dirty }">{{
            saving ? t.files.editing.savingWord : dirty ? t.files.editing.unsavedWord : t.files.editing.savedWord
          }}</span>
          <span v-else-if="dirty" class="unsaved">{{ t.files.editing.unsavedWord }} ·</span>
          <bdi class="path" :title="pathLabel">{{ pathLabel }}</bdi>
        </p>
      </div>
    </div>
    <div class="preview-actions">
      <div v-if="modeSwitch" class="modes" role="group" :aria-label="t.files.preview.view">
        <button type="button" class="button" :aria-pressed="!showSource" @click="showSource = false">
          {{ t.files.preview.rendered }}
        </button>
        <button type="button" class="button" :aria-pressed="showSource" @click="showSource = true">
          {{ t.files.preview.source }}
        </button>
      </div>
      <div class="tools">
        <slot v-if="markdown" name="document-actions" />
        <button
          v-if="markdown"
          type="button"
          class="button quiet square document-focus"
          :aria-label="t.files.preview.focusMode"
          :title="`${t.files.preview.focusMode} (${keyLabel(keys)})`"
          :aria-pressed="focused"
          :aria-keyshortcuts="ariaKeys(keys)"
          @click="toggleFocus"
        >
          <svg class="line-icon small" viewBox="0 0 16 16" aria-hidden="true">
            <path v-if="focused" d="M2 5h3V2m6 0v3h3M2 11h3v3m6 0v-3h3" />
            <path v-else d="M2 6V2h4m4 0h4v4M2 10v4h4m4 0h4v-4" />
          </svg>
        </button>
        <div v-if="!focused" class="pane-buttons">
          <SplitSessionButton :pane="pane" />
          <MaximizeButton :pane="pane" />
        </div>
        <div v-if="markdown && !focused" class="compact-pane"><PaneMenu :pane="pane" icon="panel" /></div>
        <FilePaneMenu v-if="!focused" :path="path" :pane="pane" />
        <PaneCloseButton
          v-if="!focused"
          :pane="pane"
          :show-close="!!split"
          class="quiet square close"
          @close="emit('leave', 'close')"
        />
      </div>
    </div>
  </header>
</template>

<style scoped>
.back {
  flex-shrink: 0;
}

.file-label {
  flex: 1 1 125px;
  min-width: 0;
}

.dirty {
  flex-shrink: 0;
  color: var(--amber);
}

.name bdi,
.path {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
}

.path-line {
  display: flex;
  gap: 4px;
  min-width: 0;
  margin: 3px 0 0;
  color: var(--muted);
  font-size: var(--text-s);
  white-space: nowrap;
}

.unsaved {
  flex: none;
  color: var(--text);
}

.path {
  display: block;
}

/* Unter 390 px bleibt der Name; „ungespeichert“ und der Pfad fallen weg wie Model und Ort einer Session. */
@container (max-width: 390px) {
  .bar:not(.document-bar) .path-line {
    display: none;
  }
}

.preview-actions {
  display: flex;
  flex-wrap: wrap;
  min-width: 0;
  max-width: 100%;
  align-items: center;
  justify-content: flex-end;
  gap: 4px;
  margin-left: auto;
}

.preview-actions .button {
  min-height: 29px;
  padding: 4px 7px;
  font-size: var(--text-s);
}

/* Gegen das Polster der Zeile: Schließen bleibt quadratisch (.square). */
.preview-actions .close {
  padding: 0;
}

.modes {
  display: flex;
  flex-wrap: wrap;
  gap: 2px;
  padding: 2px;
  border: 1px solid var(--line);
  border-radius: var(--radius-m);
}

.modes .button {
  min-height: 0;
  padding: 3px 6px;
  color: var(--muted);
  background: transparent;
  border-color: transparent;
}

.modes .button:hover {
  color: var(--text);
  background: var(--hover);
}

.modes .button[aria-pressed='true'] {
  color: var(--accent);
  background: var(--selected);
}

@container (max-width: 280px) {
  .bar {
    gap: 5px 8px;
    padding: 8px;
  }
}

.identity,
.tools,
.pane-buttons {
  display: contents;
}

.compact-pane {
  display: none;
}

.document-bar {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
}

.document-bar .identity,
.document-bar .tools {
  display: flex;
  align-items: center;
  min-width: 0;
  gap: 6px;
}

.document-bar .preview-actions {
  display: contents;
}

.document-bar .tools {
  grid-column: 3;
  justify-self: end;
}

.document-bar [role='status'] {
  flex: none;
  color: var(--text);
}

.document-bar [role='status']::after {
  content: ' ·';
  color: var(--muted);
}

@container (width < 900px) {
  .document-bar {
    grid-template-columns: minmax(0, 1fr) auto auto;
    gap: 8px;
    padding-inline: 10px;
  }
}

@container (width < 600px) {
  .compact-pane {
    display: flex;
  }

  .document-bar .pane-buttons {
    display: none;
  }

  .document-bar {
    grid-template-columns: minmax(0, 1fr) auto;
  }

  .document-bar .modes {
    grid-row: 2;
    grid-column: 1 / -1;
    justify-self: center;
  }

  .document-bar .tools {
    grid-column: 2;
    gap: 2px;
  }

  .document-bar .tools :deep(.button) {
    padding-inline: 4px;
    min-width: 28px;
  }
}
.document-focus[aria-pressed='true'] {
  background: var(--selected);
  color: var(--accent);
}
</style>
