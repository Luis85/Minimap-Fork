<script setup lang="ts">
/** Platzhalter in der Form dessen, was kommt (remote-control/374). Vorleser hören stattdessen den Satz darunter. */
import type { LoadingForm } from '../../loading-form'

defineProps<{ form: LoadingForm }>()
/** Breiten der Balken in Prozent, je Zeile, Absatz oder Nachricht eine Liste. */
const forms: Record<LoadingForm, number[][]> = {
  rows: [
    [64, 38],
    [78, 46],
    [52, 34],
    [70, 42]
  ],
  text: [[46], [96, 88, 92, 58], [94, 82, 40]],
  chat: [[52], [94, 86, 60], [38], [90, 48]],
  fields: [[30], [42], [34]]
}
</script>

<template>
  <div class="shape" :class="form" aria-hidden="true">
    <div v-for="(block, index) in forms[form]" :key="index" class="piece">
      <i v-for="(width, line) in block" :key="line" :style="{ '--width': `${width}%` }" />
    </div>
  </div>
</template>

<style scoped>
.shape {
  display: grid;
}

.piece {
  display: grid;
  gap: 10px;
  align-content: center;
}

i {
  display: block;
  width: var(--width);
  height: 11px;
  background: linear-gradient(100deg, var(--line) 30%, var(--line-strong) 50%, var(--line) 70%);
  background-size: 300% 100%;
  border-radius: 6px;
  animation: glide 1.6s ease-in-out infinite;
}

.rows .piece {
  min-height: 60px;
}

.text,
.chat {
  gap: 22px;
  padding: 12px 0;
}

.fields {
  gap: 20px;
  padding: 12px 0;
}

/* Das Feld unter seiner Beschriftung. */
.fields .piece::after {
  height: 44px;
  border: 1px solid var(--line);
  border-radius: var(--radius-m);
  content: '';
}

/* Die eigene Nachricht steht rechts in ihrer Blase. */
.chat .piece:nth-child(odd) {
  justify-self: end;
  width: 62%;
  padding: 14px;
  background: var(--surface);
  border-radius: 16px;
}

.chat .piece:nth-child(odd) i {
  width: 100%;
}

@keyframes glide {
  from {
    background-position: 100% 0;
  }

  to {
    background-position: 0 0;
  }
}

@media (prefers-reduced-motion: reduce) {
  i {
    animation: none;
  }
}
</style>
