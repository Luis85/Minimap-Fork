<script setup lang="ts">
/**
 * Der Inhalt einer Zeile der Suche (suche/02, Q7): Symbol, Titel mit
 * Hervorhebung, ein Wort zum Stand, rechts der Kontext oder das Kürzel.
 */
import type { SearchHit } from '../../search/app-search'
import AppIcon from '../ui/AppIcon.vue'
import FileGlyph from '../explorer/FileGlyph.vue'

defineProps<{ hit: SearchHit }>()
</script>

<template>
  <span class="glyph">
    <FileGlyph v-if="hit.glyph && 'file' in hit.glyph" :name="hit.glyph.file" />
    <span v-else-if="hit.glyph && 'dot' in hit.glyph" class="status-dot" :class="hit.glyph.dot" aria-hidden="true" />
    <AppIcon v-else :name="hit.icon" />
  </span>
  <span class="label">
    <bdi class="name">
      <template v-for="({ text, match }, part) in hit.parts" :key="part">
        <mark v-if="match">{{ text }}</mark><template v-else>{{ text }}</template>
      </template>
    </bdi>
    <span v-if="hit.status" class="state status-word" :class="hit.status.tone">{{ hit.status.word }}</span>
  </span>
  <kbd v-if="hit.keys" class="key-hint">{{ hit.keys }}</kbd>
  <bdi v-else-if="hit.context" class="context">{{ hit.context }}</bdi>
</template>

<style scoped>
.glyph {
  display: grid;
  flex: none;
  place-items: center;
  width: 18px;
  color: var(--muted);
}

.label {
  display: flex;
  flex: 1;
  align-items: baseline;
  gap: 8px;
  min-width: 0;
}

.name {
  overflow: hidden;
  text-overflow: ellipsis;
}

.state {
  flex: none;
  font-size: var(--text-s);
}

.context {
  flex: none;
  max-width: 40%;
  margin-inline-start: auto;
  overflow: hidden;
  text-overflow: ellipsis;
  color: var(--muted);
  font-size: var(--text-s);
}

.key-hint {
  flex: none;
  margin-inline-start: auto;
}

mark {
  color: var(--accent);
  background: transparent;
  font-weight: 750;
}
</style>
