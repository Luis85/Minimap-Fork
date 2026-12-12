<script setup lang="ts">
/**
 * Navigation des Studios (design-studio/09, Konzept §4): Zurück, Vorwärts, Neu
 * laden oder Stopp, Adressfeld mit getrenntem Editiertext und bestätigter Adresse
 * (Enter lädt, Esc stellt die bestätigte wieder her) und die Herkunft als Wort.
 */
import { computed, ref, useTemplateRef, watch } from 'vue'
import { addressOf, originKindOf } from '../../../../shared/browser'
import { useMessages } from '../../composables/use-i18n'
import { useBrowserTabsStore } from '../../stores/browser-tabs'
import AppIcon from '../ui/AppIcon.vue'

const store = useBrowserTabsStore()
const t = useMessages()
const input = useTemplateRef('input')

const confirmed = computed(() => (store.active?.source ? addressOf(store.active.source) : ''))
const editing = ref(confirmed.value)
watch(confirmed, (address) => {
  editing.value = address
})
watch(
  () => store.activeId,
  () => {
    editing.value = confirmed.value
  }
)

const guest = computed(() => store.active?.guest)
const loading = computed(() => guest.value?.loading ?? false)
const origin = computed(() => store.active?.source && t.value.browser.origin[originKindOf(store.active.source)])

function submit(): void {
  void store.load(editing.value)
}

function onKey(event: KeyboardEvent): void {
  if (event.key !== 'Escape' || editing.value === confirmed.value) return
  event.preventDefault()
  event.stopPropagation()
  editing.value = confirmed.value
}

defineExpose({ focusAddress: () => input.value?.focus() })
</script>

<template>
  <div class="navbar">
    <button
      type="button"
      class="icon-button"
      :aria-label="t.browser.back"
      :disabled="!guest?.canGoBack"
      @click="store.back()"
    >
      <AppIcon name="back" />
    </button>
    <button
      type="button"
      class="icon-button"
      :aria-label="t.browser.forward"
      :disabled="!guest?.canGoForward"
      @click="store.forward()"
    >
      <AppIcon name="forward" />
    </button>
    <button v-if="loading" type="button" class="icon-button" :aria-label="t.browser.stop" @click="store.stop()">
      <AppIcon name="close" />
    </button>
    <button
      v-else
      type="button"
      class="icon-button"
      :aria-label="t.browser.reload"
      :disabled="!store.active?.source"
      @click="store.reload()"
    >
      <AppIcon name="reload" />
    </button>
    <form class="address" @submit.prevent="submit">
      <span v-if="origin" class="origin">{{ origin }}</span>
      <input
        ref="input"
        v-model="editing"
        :aria-label="t.browser.address"
        spellcheck="false"
        autocomplete="off"
        @keydown="onKey"
      />
    </form>
  </div>
</template>

<style scoped>
.navbar {
  display: flex;
  flex: none;
  align-items: center;
  gap: 4px;
  height: 44px;
  padding: 0 8px;
  background: var(--base);
}

.address {
  display: flex;
  flex: 1;
  align-items: center;
  gap: 8px;
  min-width: 0;
  height: 30px;
  margin-inline: 4px;
  padding: 0 4px 0 9px;
  background: var(--inset);
  border: 1px solid var(--field-line);
  border-radius: var(--radius-m);
}

.address:focus-within {
  border-color: var(--line-accent);
}

.address input {
  flex: 1;
  min-width: 0;
  padding: 0;
  color: var(--text);
  background: none;
  border: 0;
  outline: none;
  font: var(--text-m) var(--mono);
}

.origin {
  flex: none;
  padding: 1px 7px;
  color: var(--muted);
  border: 1px solid var(--line);
  border-radius: var(--radius-round);
  font-size: var(--text-s);
  white-space: nowrap;
}
</style>
