<script setup lang="ts">
/** Der Kopf einer geöffneten Ansicht: zurück, ihr Name, darunter ihr Stand und rechts, was dazugehört. Beim Öffnen geht der Fokus auf den Namen. */
import { onMounted, useTemplateRef } from 'vue'
import AppIcon from '../../components/ui/AppIcon.vue'
import { useRemoteText } from '../composables/use-remote-text'

defineProps<{ title: string }>()
defineEmits<{ back: [] }>()
const slots = defineSlots<{ default?(): unknown; end?(): unknown }>()
const t = useRemoteText()
const heading = useTemplateRef('heading')
onMounted(() => heading.value?.focus())
</script>

<template>
  <header class="top sub">
    <button type="button" class="icon-button back" :aria-label="t.back" @click="$emit('back')">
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
