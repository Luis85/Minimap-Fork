<script setup lang="ts">
import { computed, onMounted, useTemplateRef } from 'vue'
import { useMessages } from '../../composables/use-i18n'
import { useImportDrop } from '../../composables/use-import-drop'
import { useImportStore } from '../../stores/outside-import'
const messages = useMessages()
const t = computed(() => messages.value.outsideImport)
const store = useImportStore()
const drop = useImportDrop()
const heading = useTemplateRef('heading')
onMounted(() => heading.value?.focus({ preventScroll: true }))
</script>
<template>
  <main class="imports" @dragover="drop.over" @drop="drop.receive($event)" @paste="drop.receive($event)">
    <section>
      <h1 ref="heading" tabindex="-1">{{ t.title }}</h1>
      <p v-if="store.reason" role="alert">{{ t.reason[store.reason] }}</p>
      <fieldset :disabled="store.busy">
        <div class="sources">
          <div class="actions">
            <button type="button" class="button" data-import="files" @click="store.select('files')">
              {{ t.files }}
            </button>
            <button type="button" class="button" data-import="folders" @click="store.select('folders')">
              {{ t.folders }}
            </button>
          </div>
          <p v-if="!store.source" class="hint">{{ t.drop }}</p>
          <div v-else class="paths"><div v-for="path in store.source.sources" :key="path">{{ path }}</div></div>
        </div>
        <label class="field"
          >{{ t.target }}<input v-model="store.options.target" data-import="target" :placeholder="t.root"
        /></label>
        <label
          ><input v-model="store.options.contents" data-import="contents" type="checkbox" /> {{ t.contents }}</label
        >
      </fieldset>
    </section>
  </main>
</template>
<style scoped>
.imports {
  height: 100%;
  min-height: 0;
  overflow: auto;
  background: var(--base);
  padding: clamp(12px, 3vw, 32px);
}
section {
  max-width: 980px;
  margin: auto;
}
h1 {
  font-size: var(--text-display);
  margin: 0 0 20px;
}
fieldset {
  display: grid;
  gap: 14px;
  padding: 0;
  border: 0;
  margin: 0;
  min-width: 0;
}
.sources {
  padding: 18px;
  border: 1px dashed var(--line-strong);
  border-radius: var(--radius-m);
  background: var(--inset);
}
.actions {
  display: flex;
  gap: 8px;
  align-items: center;
  flex-wrap: wrap;
}
.paths {
  overflow: auto;
  max-height: 90px;
  overflow-wrap: anywhere;
  margin-top: 12px;
}
.hint {
  margin: 10px 0 0;
  color: var(--muted);
}
[role='alert'] {
  color: var(--amber);
}
</style>
