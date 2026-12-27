<script setup lang="ts">
/** Der Pfeil, den ein Wisch vom Rand ins Bild zieht; ausgefüllt gilt er beim Loslassen. */
import AppIcon from '../../../components/ui/AppIcon.vue'
import type { Pull } from '../../composables/use-edge-swipe'

defineProps<{ pull: Pull }>()
</script>

<template>
  <div
    class="hint"
    :class="[pull.edge, { counts: pull.amount === 1 }]"
    :style="{ '--pulled': pull.amount }"
    aria-hidden="true"
  >
    <AppIcon name="left" />
  </div>
</template>

<style scoped>
.hint {
  --from: -48px;

  position: absolute;
  top: calc(50% - 22px);
  z-index: 2;
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  box-sizing: border-box;
  color: var(--muted);
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--radius-round);
  transform: translateX(calc(var(--from) * (1 - var(--pulled))));
  pointer-events: none;
}

.hint.left {
  left: calc(env(safe-area-inset-left) + 12px);
}

.hint.right {
  --from: 48px;

  right: calc(env(safe-area-inset-right) + 12px);
}

.hint.right :deep(.ui-icon) {
  transform: scaleX(-1);
}

.hint.counts {
  color: var(--base);
  background: var(--text);
  border-color: var(--text);
}

/* Ohne Bewegung erscheint er erst, wenn der Wisch gilt. */
@media (prefers-reduced-motion: reduce) {
  .hint {
    transform: none;
  }

  .hint:not(.counts) {
    display: none;
  }
}
</style>
