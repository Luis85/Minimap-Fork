<script setup lang="ts">
/**
 * Markdown einer Nachricht auf dem Handy, ohne den Arbeits-Thread der App. HTML darin ist Text, Verweise und Bilder
 * bleiben inaktiv (`inertHtml`), nichts lädt aus dem Internet nach. Nur ein Ticket oder Pull Request, das der Rechner im
 * Projekt fand, öffnet ein Tipp (remote-control/275).
 */
import { computed, useTemplateRef } from 'vue'
import CodeCopy from '../../../components/sessions/CodeCopy.vue'
import { currentLanguage } from '../../../composables/use-i18n'
import { renderMessageMarkdown } from '../../../preview/markdown-message'
import { inertHtml } from '../../../sessions/native-block-view'
import { copyText } from '../../clipboard'
import { linkedHtml, REFERENCE } from '../../chat/linked-html'
import { useReferences } from '../../composables/use-references'
import { useInnerFocus } from '../../composables/use-view-focus'

const props = defineProps<{
  text: string
  /** Der Text wächst noch; ein halber Codeblock lässt sich nicht kopieren. */
  grows?: boolean
  /** Die Nachricht, in der er steht. */
  place?: number | undefined
}>()
const root = useTemplateRef('root')
const { leads, idOf, open } = useReferences(() => props.place)
const inert = computed(() => inertHtml(renderMessageMarkdown(props.text, currentLanguage())))
const html = computed(() => linkedHtml(inert.value, leads, props.grows))
const links = () => [...(root.value?.querySelectorAll<HTMLElement>(`[${REFERENCE}]`) ?? [])]
const textOf = (link: HTMLElement) => link.getAttribute(REFERENCE) ?? ''
useInnerFocus(root, (id) => links().find((link) => idOf(textOf(link)) === id))
function tapped({ target }: Event): void {
  const link = links().find((one) => target instanceof Node && one.contains(target))
  if (link) open(textOf(link))
}
</script>

<template>
  <div ref="root" class="text" @click="tapped" @keydown.enter="tapped" v-html="html"></div>
  <CodeCopy :root="root" :html="html" :grows="grows" :write="copyText" />
</template>

<style scoped>
.text {
  min-width: 0;
  font-size: var(--text-reader);
  line-height: 1.6;
  overflow-wrap: anywhere;
}

/* Ohne Gewicht: Am Anfang und Ende der Nachricht gilt kein Abstand. */
.text :deep(:where(pre, .chat-code)) {
  margin: 12px 0;
}

.text :deep(> :first-child) {
  margin-top: 0;
}

.text :deep(> :last-child) {
  margin-bottom: 0;
}

.text :deep(:is(h1, h2, h3, h4)) {
  margin: 18px 0 6px;
  font-size: var(--text-l);
  line-height: 1.35;
}

.text :deep(:is(ul, ol)) {
  padding-left: 22px;
}

.text :deep(code) {
  font-family: var(--mono);
  font-size: var(--text-m);
}

.text :deep(:not(pre) > code) {
  padding: 1px 4px;
  background: var(--hover);
  border-radius: var(--radius-s);
}

.text :deep(pre) {
  padding: 10px 12px;
  overflow-x: auto;
  background: var(--inset);
  border: 1px solid var(--line);
  border-radius: var(--radius-m);
  overflow-wrap: normal;
}

/* Rahmen und Platz des Knopfs aus `CodeCopy.vue`: eine eigene Spalte, damit er auch beim Rollen keinen Code verdeckt. In
   einem langen Block wandert er darin mit, bis zu dessen Unterkante (remote-control/247). */
.text :deep(.chat-code) {
  display: flex;
  background: var(--inset);
  border: 1px solid var(--line);
  border-radius: var(--radius-m);
}

.text :deep(.chat-code pre) {
  flex: 1;
  min-width: 0;
  margin: 0;
  background: none;
  border: 0;
}

.text :deep(.chat-code-copy) {
  position: sticky;
  top: var(--covered-top, 0px);
  flex: none;
  align-self: flex-start;
  min-width: 44px;
  min-height: 44px;
}

.text :deep(.chat-code-copy .icon-button) {
  color: var(--muted);
  background: none;
  border: 0;
}

/* Eine breite Tabelle rollt für sich, nicht der ganze Verlauf. */
.text :deep(table) {
  display: block;
  max-width: 100%;
  overflow-x: auto;
  border-collapse: collapse;
  overflow-wrap: normal;
}

.text :deep(:is(th, td)) {
  padding: 4px 10px;
  border: 1px solid var(--line);
}

.text :deep(blockquote) {
  margin-left: 0;
  padding-left: 12px;
  color: var(--muted);
  border-left: 1px solid var(--line-strong);
}

/* Was nichts öffnet, sieht auch nicht so aus. */
.text :deep(a) {
  color: inherit;
  text-decoration: none;
}

.text :deep(.image-note) {
  color: var(--muted);
}
</style>
