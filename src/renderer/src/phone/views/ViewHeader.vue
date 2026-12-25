<script setup lang="ts">
/** Der Kopf einer geöffneten Ansicht: zurück, ihr Name, darunter ihr Stand und rechts, was dazugehört. Beim Öffnen geht der Fokus auf den Namen. */
import { onMounted, useTemplateRef } from 'vue'
import AppIcon from '../../components/ui/AppIcon.vue'
import { useRemoteText } from '../composables/use-remote-text'

const props = defineProps<{
  title: string
  /** Der Reiter selbst: nichts, wohin es zurückginge, und alles in einer Zeile. */
  root?: boolean
}>()
defineEmits<{ back: [] }>()
const slots = defineSlots<{ default?(): unknown; end?(): unknown }>()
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
      <div v-if="slots.default" class="line"><slot /></div>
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

.root {
  padding-left: 16px;
}

.root .name {
  display: flex;
  gap: 12px;
  align-items: center;
}

.top.root .name h1 {
  flex: none;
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
