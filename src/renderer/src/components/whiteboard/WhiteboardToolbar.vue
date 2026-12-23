<script setup lang="ts">
/** Die Leiste des Whiteboards unten in der Mitte: Werkzeug, Farbe, zurücknehmen, leeren, schließen. */
import { INKS } from '../../../../shared/whiteboard/board'
import { useMessages } from '../../composables/use-i18n'
import { TOOLS, type Tool } from '../../whiteboard/tools'
import AppIcon from '../ui/AppIcon.vue'

defineProps<{ empty: boolean; undoable: boolean }>()
const tool = defineModel<Tool>('tool', { required: true })
const color = defineModel<string>('color', { required: true })
const emit = defineEmits<{ undo: []; clear: []; close: [] }>()

const t = useMessages()
const ICONS = { laser: 'laser', pen: 'rename', arrow: 'drawArrow' } as const
</script>

<template>
  <div class="tools" role="toolbar" :aria-label="t.whiteboard.board" @pointerdown.stop @dblclick.stop>
    <button
      v-for="{ id, key } in TOOLS"
      :key="id"
      type="button"
      class="icon-button square"
      :aria-label="t.whiteboard.tools[id]"
      :title="`${t.whiteboard.tools[id]} (${key})`"
      :aria-pressed="tool === id"
      @click="tool = id"
    >
      <AppIcon :name="ICONS[id]" />
    </button>
    <i class="line"></i>
    <button
      v-for="(ink, name) in INKS"
      :key="name"
      type="button"
      class="ink"
      :style="{ '--ink': ink }"
      :aria-label="t.whiteboard.inks[name]"
      :title="t.whiteboard.inks[name]"
      :aria-pressed="color === ink"
      :disabled="tool === 'laser'"
      @click="color = ink"
    ></button>
    <i class="line"></i>
    <button
      type="button"
      class="icon-button square"
      :aria-label="t.whiteboard.undo"
      :title="t.whiteboard.undo"
      :disabled="!undoable"
      @click="emit('undo')"
    >
      <AppIcon name="undo" />
    </button>
    <button
      type="button"
      class="icon-button square"
      :aria-label="t.whiteboard.clear"
      :title="t.whiteboard.clear"
      :disabled="empty"
      @click="emit('clear')"
    >
      <AppIcon name="trash" />
    </button>
    <i class="line"></i>
    <button
      type="button"
      class="icon-button square"
      :aria-label="t.whiteboard.close"
      :title="`${t.whiteboard.close} (Esc)`"
      @click="emit('close')"
    >
      <AppIcon name="close" />
    </button>
  </div>
</template>

<style scoped>
.tools {
  position: absolute;
  bottom: 16px;
  left: 50%;
  display: flex;
  align-items: center;
  gap: 4px;
  box-sizing: border-box;
  max-width: calc(100% - 24px);
  padding: 5px;
  background: var(--sidebar);
  border: 1px solid var(--line-strong);
  border-radius: var(--radius-m);
  cursor: default;
  transform: translateX(-50%);
}

.ui-icon {
  width: 18px;
  height: 18px;
}

.icon-button[aria-pressed='true'] {
  color: var(--accent);
  background: var(--selected);
}

.line {
  flex: none;
  width: 1px;
  height: 20px;
  margin-inline: 4px;
  background: var(--line);
}

.ink {
  display: grid;
  flex: none;
  place-items: center;
  width: 26px;
  height: 26px;
  padding: 0;
  background: none;
  border: 2px solid transparent;
  border-radius: var(--radius-round);
  cursor: pointer;
}

.ink::before {
  width: 16px;
  height: 16px;
  background: var(--ink);
  border-radius: var(--radius-round);
  content: '';
}

.ink:disabled {
  cursor: default;
  opacity: 0.35;
}

.ink[aria-pressed='true'] {
  border-color: var(--accent);
}
</style>
