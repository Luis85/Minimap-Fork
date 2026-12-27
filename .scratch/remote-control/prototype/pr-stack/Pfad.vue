<script setup lang="ts">
/** Bleibt auch vor einem geöffneten Zettel erreichbar. Die Reihenfolge stammt allein aus der Herkunft. */
import { computed, useTemplateRef } from 'vue'
import { ChevronRight, ChevronDown, GitPullRequest, MessageSquare, X, Route } from '@lucide/vue'
import type { Note } from './baum'

const props = defineProps<{ nodes: Note[]; compact?: boolean; readOnly?: boolean }>()
const emit = defineEmits<{ visit: [note: Note] }>()
const start = computed(() => props.nodes[0]!)
const current = computed(() => props.nodes.at(-1)!)
const panel = useTemplateRef('panel')
function show() {
  panel.value?.showModal()
  panel.value?.querySelector('ol')?.scrollTo(0, 0)
}
function visit(note: Note) {
  panel.value?.close()
  emit('visit', note)
}
</script>
<template>
  <button
    type="button"
    class="path-button"
    :class="{ compact }"
    aria-haspopup="dialog"
    :aria-label="'Gedankenpfad öffnen · ' + nodes.length + ' Zettel · ' + current.title"
    @click="show"
  >
    <Route aria-hidden="true" />
    <span v-if="!compact" class="ends">
      <span>{{ start.title }} <span v-if="nodes.length === 1">· Erster Chat</span></span>
      <strong v-if="nodes.length > 1">{{ current.branch ? '#' + current.id + ' · ' : '' }}{{ current.title }}</strong>
    </span>
    <span class="count">Pfad · {{ nodes.length }}</span>
    <ChevronDown aria-hidden="true" />
  </button>
  <dialog ref="panel" aria-label="Gedankenpfad" @click.self="panel?.close()" @cancel.stop>
    <div class="trail">
      <header>
        <div>
          <h2>Gedankenpfad · {{ nodes.length }} Zettel</h2>
          <p>
            <span v-if="nodes.length > 1">{{ start.title }} → </span>{{ current.branch ? '#' + current.id + ' · ' : ''
            }}{{ current.title }}
          </p>
        </div>
        <button type="button" aria-label="Pfad schließen" autofocus @click="panel?.close()"><X /></button>
      </header>
      <ol>
        <li v-for="(node, i) in nodes" :key="node.id" :class="{ last: node === current }">
          <button
            type="button"
            class="step"
            :disabled="readOnly"
            :aria-current="node === current ? 'location' : undefined"
            @click="visit(node)"
          >
            <span class="number">{{ i + 1 }}</span>
            <span class="words">
              <span class="kind"
                ><GitPullRequest v-if="node.branch" /><MessageSquare v-else />
                <span v-if="node.branch">#{{ node.id }}</span><span v-else>{{ i === 0 ? 'Erster Chat' : 'Chat' }}</span>
                <b v-if="node === current">Hier bist du</b>
              </span>
              <strong>{{ node.title }}</strong>
              <span class="thought">{{ node.thought }}</span>
            </span>
            <ChevronRight v-if="!readOnly" aria-hidden="true" />
          </button>
        </li>
      </ol>
    </div>
  </dialog>
</template>
<style scoped>
button {
  appearance: none;
  display: flex;
  align-items: center;
  color: inherit;
  text-align: left;
  background: transparent;
  border: 0;
  cursor: pointer;
  font: inherit;
  min-height: 44px;
}
button:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: -3px;
}
svg {
  width: 18px;
  height: 18px;
  flex: none;
}
.path-button {
  padding: 6px 12px;
  gap: 8px;
  min-width: 0;
  flex: 1;
  color: var(--accent);
  font-size: var(--text-base);
}
.path-button:hover,
header button:hover,
.step:hover:not(:disabled) {
  background: var(--hover);
}
.ends {
  display: grid;
  min-width: 0;
  line-height: 1.45;
  gap: 1px;
}
.ends > span,
.count,
header p {
  font-size: var(--text-m);
  color: var(--muted);
}
.ends > span,
.ends > strong {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.ends > strong {
  color: var(--text);
}
.count {
  margin-left: auto;
  color: var(--accent);
  white-space: nowrap;
}
.compact {
  gap: 4px;
  padding-inline: 6px;
  flex: none;
  margin-left: auto;
  border-radius: var(--radius-l);
}
.compact svg:first-child {
  width: 16px;
}
.compact .count {
  font-size: var(--text-base);
}
dialog {
  background: var(--surface);
  color: var(--text);
  margin: auto;
  width: min(460px, 100%);
  max-width: 100%;
  padding: 0;
  border: 1px solid var(--line-strong);
  border-radius: var(--radius-xl);
  overflow: hidden;
}
dialog::backdrop {
  background: var(--backdrop);
}
.trail {
  display: flex;
  flex-direction: column;
  max-height: 90dvh;
  isolation: isolate;
  text-align: left;
  font-size: var(--text-base);
}
header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 12px 10px 20px;
  gap: 12px;
  border-bottom: 1px solid var(--line);
}
header div {
  min-width: 0;
}
header p {
  overflow-wrap: anywhere;
  white-space: normal;
}
header button {
  justify-content: center;
  width: 44px;
  flex: none;
  border-radius: var(--radius-round);
}
h2,
p {
  margin: 0;
  line-height: 1.5;
}
h2 {
  font-size: var(--text-l);
}
ol {
  margin: 0;
  list-style: none;
  padding: 6px 8px 18px;
  overflow: auto;
  overscroll-behavior: contain;
}
li {
  position: relative;
}
li:not(.last)::before {
  position: absolute;
  content: '';
  top: 21px;
  bottom: -21px;
  left: 25px;
  border-left: 2px solid var(--line-accent);
  pointer-events: none;
  z-index: 1;
}
.step {
  position: relative;
  align-items: flex-start;
  gap: 12px;
  width: 100%;
  padding: 7px 12px;
  border-radius: var(--radius-l);
}
.step:disabled {
  cursor: default;
}
.step > svg {
  align-self: center;
  color: var(--muted);
}
.number {
  box-sizing: border-box;
  display: grid;
  place-items: center;
  flex: none;
  width: 28px;
  height: 28px;
  border-radius: 50%;
  background: var(--surface);
  border: 1px solid var(--line-accent);
  color: var(--accent);
  z-index: 2;
  font-variant-numeric: tabular-nums;
}
.last .step {
  background: var(--selected);
}
.last .number {
  background: var(--primary-fill);
  color: var(--on-primary);
  font-weight: 600;
}
.kind {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: var(--text-m);
  color: var(--muted);
  flex-wrap: wrap;
}
.kind svg {
  width: 15px;
  height: 15px;
}
.kind b {
  color: var(--accent);
  margin-left: auto;
  font-weight: 500;
}
.words {
  display: grid;
  gap: 2px;
  flex: 1;
  min-width: 0;
  overflow-wrap: anywhere;
  line-height: 1.32;
}
.words strong {
  font-size: var(--text-reader);
}
.thought {
  color: var(--muted);
}
@media (max-width: 540px) {
  dialog {
    margin: auto 0 54px;
  }
  .trail {
    max-height: calc(100dvh - 60px);
  }

  .thought {
    font-size: var(--text-m);
  }
  ol {
    padding-bottom: max(12px, env(safe-area-inset-bottom));
  }

  .step {
    gap: 8px;
    padding-right: 6px;
  }
  .step > svg {
    width: 14px;
  }
}
@media (max-width: 365px) {
  .path-button:not(.compact) {
    padding-inline: 6px;
    gap: 6px;
  }
  .path-button:not(.compact) > svg:first-child {
    display: none;
  }
}
</style>
