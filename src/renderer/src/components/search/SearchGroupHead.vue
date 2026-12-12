<script setup lang="ts">
/**
 * Der Kopf einer Gruppe der Suche (suche/02): ihr Name und „Mehr …“, das in
 * ihren Reiter wechselt. Eine Gruppe je Datei (Reiter „Text“, suche/06) zeigt
 * stattdessen Symbol, Namen und Ordner der Datei.
 */
import type { SearchGroup, SearchTab } from '../../search/app-search'
import AppIcon from '../ui/AppIcon.vue'
import FileGlyph from '../explorer/FileGlyph.vue'
import { useMessages } from '../../composables/use-i18n'

defineProps<{ group: SearchGroup; name: string }>()
const emit = defineEmits<{ more: [tab: SearchTab] }>()
const t = useMessages()
</script>

<template>
  <div :id="`app-search-group-${group.id}`" class="group-head" :class="{ file: group.head }">
    <template v-if="group.head">
      <span class="glyph">
        <FileGlyph v-if="group.head.glyph" :name="group.head.glyph.file" />
        <AppIcon v-else :name="group.head.icon" />
      </span>
      <bdi class="head-name">{{ group.head.parts.map(({ text }) => text).join('') }}</bdi>
      <bdi v-if="group.head.context" class="folder">{{ group.head.context }}</bdi>
    </template>
    <span v-else>{{ name }}</span>
    <button v-if="group.more" type="button" class="button quiet more" tabindex="-1" @click="emit('more', group.more)">
      {{ t.search.more(name) }}
    </button>
  </div>
</template>

<style scoped>
.group-head {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 9px 3px;
  color: var(--muted);
  font-size: var(--text-s);
  font-weight: 600;
}

.group-head.file {
  gap: 9px;
  min-width: 0;
  color: var(--text);
  font-size: var(--text-m);
  font-weight: 400;
  white-space: nowrap;
}

.group-head.file .glyph {
  display: grid;
  flex: none;
  place-items: center;
  width: 18px;
  color: var(--muted);
}

.group-head.file .head-name,
.group-head.file .folder {
  overflow: hidden;
  text-overflow: ellipsis;
}

.group-head.file .folder {
  color: var(--muted);
  font-size: var(--text-s);
}

.group-head .more {
  min-height: 0;
  margin-inline-start: auto;
  padding: 0 6px;
  font-weight: 400;
}
</style>
