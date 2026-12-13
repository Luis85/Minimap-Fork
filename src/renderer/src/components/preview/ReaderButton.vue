<script setup lang="ts">
import { computed, ref, useId, useTemplateRef, watch } from 'vue'
import { readerDefaults, type ReaderSettings } from '../../../../shared/settings'
import { useMessages } from '../../composables/use-i18n'
import { useSettingsStore } from '../../stores/settings'
import ModalDialog from '../ui/ModalDialog.vue'
import AppIcon from '../ui/AppIcon.vue'

const open = ref(false)
const trigger = useTemplateRef('trigger')
// WebKit fokussiert Schalter beim Anklicken nicht immer. Erst nach dem Dialogabbau zurückkehren.
watch(
  open,
  (visible) => {
    if (!visible) trigger.value?.focus({ preventScroll: true })
  },
  { flush: 'post' }
)
const title = useId()
const messages = useMessages()
const labels = computed(() => messages.value.files.reader)
const settings = useSettingsStore()

/** Jede Wahl gilt sofort für alle offenen Markdown-Dateien. */
function choice<K extends keyof ReaderSettings>(key: K) {
  return computed({
    get: () => settings.values.markdownReader[key],
    set: (value: ReaderSettings[K]) =>
      settings.set('markdownReader', { ...settings.values.markdownReader, [key]: value })
  })
}

const theme = choice('theme')
const selection = computed({
  get: () => settings.values.markdownSelection,
  set: (value) => settings.set('markdownSelection', value)
})
const linkPreview = computed({
  get: () => settings.values.markdownLinkPreview,
  set: (value) => settings.set('markdownLinkPreview', value)
})
const shortCode = computed({
  get: () => settings.values.markdownShortCode,
  set: (value) => settings.set('markdownShortCode', value)
})
const initialMode = computed({
  get: () => settings.values.markdownMode,
  set: (value) => settings.set('markdownMode', value)
})
const doubleClick = computed({
  get: () => settings.values.markdownDoubleClick,
  set: (value) => settings.set('markdownDoubleClick', value)
})
const font = choice('font')
const size = choice('size')
const width = choice('width')
const leading = choice('leading')
const metadata = choice('metadata')
</script>

<template>
  <button
    type="button"
    ref="trigger"
    class="button quiet reader-button"
    :title="labels.title"
    :aria-label="labels.title"
    aria-haspopup="dialog"
    @click="open = true"
  >
    {{ labels.button }}
  </button>
  <ModalDialog
    v-if="open"
    class="modal-dialog reader-dialog"
    :aria-labelledby="title"
    return-focus
    @close="open = false"
  >
    <header class="dialog-heading">
      <h1 :id="title">{{ labels.title }}</h1>
      <button
        type="button"
        class="button quiet close"
        :aria-label="messages.sessionDialogs.closeDialog"
        @click="open = false"
      >
        <AppIcon name="close" />
      </button>
    </header>
    <div class="choices">
      <label>
        {{ labels.theme }}
        <select v-model="theme" name="theme">
          <option v-for="(label, value) in labels.themes" :key="value" :value="value">{{ label }}</option>
        </select>
      </label>
      <label
        >{{ labels.font }}
        <select v-model="font" name="font" autofocus>
          <option v-for="(label, value) in labels.fonts" :key="value" :value="value">{{ label }}</option>
        </select>
      </label>
      <label
        >{{ labels.size(size) }}
        <input v-model.number="size" type="range" min="13" max="22" step="1" />
      </label>
      <label
        >{{ labels.width }}
        <select v-model="width" name="width">
          <option v-for="(label, value) in labels.widths" :key="value" :value="value">{{ label }}</option>
        </select>
      </label>
      <label
        >{{ labels.leading }}
        <select v-model="leading" name="leading">
          <option v-for="(label, value) in labels.spacings" :key="value" :value="value">{{ label }}</option>
        </select>
      </label>
      <label class="metadata"><input v-model="metadata" type="checkbox" />{{ labels.metadata }}</label>
      <label
        >{{ messages.files.markdown.modeLabel }}
        <select v-model="initialMode" name="markdown-mode">
          <option v-for="(label, value) in messages.files.markdown.modes" :key="value" :value="value">
            {{ label }}
          </option>
        </select>
      </label>
      <label class="metadata"
        ><input v-model="doubleClick" name="markdown-double-click" type="checkbox" />{{
          messages.files.markdown.doubleClick
        }}</label
      >
      <label class="metadata"
        ><input v-model="shortCode" type="checkbox" name="short-code" />{{ messages.codeBlocks.shorten }}</label
      >
      <label class="metadata"
        ><input v-model="linkPreview" type="checkbox" name="link-preview" />{{ messages.documentLinks.enable }}</label
      >
      <label class="metadata"
        ><input v-model="selection" type="checkbox" name="selection-actions" />{{
          messages.selectionActions.enable
        }}</label
      >
    </div>
    <footer class="actions">
      <button type="button" class="button quiet reset" @click="settings.set('markdownReader', readerDefaults())">
        {{ labels.reset }}
      </button>
      <button type="button" class="button primary" @click="open = false">{{ labels.done }}</button>
    </footer>
  </ModalDialog>
</template>

<style scoped>
.reader-button {
  flex: none;
  padding-inline: 8px;
  min-height: 29px;
  font-weight: 600;
}

.reader-dialog {
  width: min(390px, calc(100vw - 32px));
  white-space: normal;
  font: var(--text-base)/1.5 var(--sans);
}

.choices {
  display: grid;
  gap: 12px;
  padding: 16px;
}

.choices label {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 6px;
}

.choices select,
.choices input[type='range'] {
  width: min(100%, 190px);
  margin: 0;
}

.choices .metadata {
  justify-content: flex-start;
}

.reset {
  margin-right: auto;
}
</style>
