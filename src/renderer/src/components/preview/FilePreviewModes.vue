<script setup lang="ts">
import { useMessages } from '../../composables/use-i18n'
import type { SettingValue } from '../../../../shared/settings'

defineProps<{ markdown: boolean }>()
const mode = defineModel<SettingValue<'markdownMode'>>('mode', { required: true })
const showSource = defineModel<boolean>('showSource', { required: true })
const t = useMessages()
</script>
<template>
  <div class="modes" role="group" :aria-label="t.files.preview.view">
    <template v-if="markdown">
      <button
        v-for="(title, key) in t.files.markdown.modes"
        :key="key"
        type="button"
        class="button"
        :data-mode="key"
        :aria-pressed="mode === key"
        @click="mode = key"
      >
        {{ title }}
      </button>
    </template>
    <template v-else>
      <button type="button" class="button" :aria-pressed="!showSource" @click="showSource = false">
        {{ t.files.preview.rendered }}
      </button>
      <button type="button" class="button" :aria-pressed="showSource" @click="showSource = true">
        {{ t.files.preview.source }}
      </button>
    </template>
  </div>
</template>
<style scoped>
.modes {
  display: flex;
  flex-wrap: wrap;
  gap: 2px;
  padding: 2px;
  border: 1px solid var(--line);
  border-radius: var(--radius-m);
}

.modes .button {
  font-size: var(--text-s);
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
</style>
