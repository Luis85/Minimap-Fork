<script setup lang="ts">
/** Der Kopf einer geöffneten Ansicht: zurück, ihr Name, darunter ihr Stand und rechts, was dazugehört. Beim Öffnen geht der Fokus auf den Namen. */
import { onMounted, useTemplateRef } from 'vue'
import AppIcon from '../../components/ui/AppIcon.vue'
import { useRemoteText } from '../composables/use-remote-text'

const props = defineProps<{
  title: string
  /** Der Reiter selbst: nichts, wohin es zurückginge, und alles in einer Zeile. Mit `pick` wechselt der Name auf Tippen. */
  root?: boolean
}>()
defineEmits<{ back: [] }>()
const slots = defineSlots<{ default?(): unknown; pick?(): unknown; end?(): unknown }>()
const t = useRemoteText()
const heading = useTemplateRef('heading')
// Der Reiter selbst öffnet sich nicht: Beim Laden der Seite bleibt der Fokus, wo er ist.
onMounted(() => props.root || heading.value?.focus())
</script>

<template>
  <header class="top sub" :class="{ root }">
    <button v-if="!root" type="button" class="icon-button back" :aria-label="t.back" @click="$emit('back')">
      <AppIcon name="back" />
    </button>
    <div class="name">
      <h1 ref="heading" tabindex="-1">{{ title }}</h1>
      <AppIcon v-if="slots.pick" class="picks" name="down" />
      <div v-if="slots.default" class="line"><slot /></div>
      <!-- Ein Auswahlfeld, unsichtbar über Name und Stand: Es öffnet die Liste des Handys. -->
      <slot name="pick" />
    </div>
    <slot name="end" />
  </header>
</template>

<style scoped>
.name {
  flex: 1;
  min-width: 0;
}

/* Mit einem Stand darunter bleibt dem Namen eine Zeile. */
.top .name:has(.line) h1 {
  -webkit-line-clamp: 1;
}

.top.sub.root {
  padding-left: 16px;
}

.root .name {
  position: relative;
  display: flex;
  gap: 4px;
  align-items: center;
  min-height: 44px;
}

.top.root .name h1 {
  flex: 0 1 auto;
}

.root .line {
  flex: none;
  margin-left: 8px;
}

.picks {
  color: var(--muted);
}

.name :slotted(select) {
  position: absolute;
  inset: 0;
  width: 100%;
  opacity: 0;
  cursor: pointer;
}

.name:has(select:focus-visible) {
  outline: 2px solid var(--accent);
  outline-offset: -2px;
  border-radius: var(--radius-m);
}

.line {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
  color: var(--muted);
  font-size: var(--text-m);
  white-space: nowrap;
}
</style>
