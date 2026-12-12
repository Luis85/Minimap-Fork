<script setup lang="ts">
/**
 * Gerendertes Markdown, etwa einer Datei oder einer Nachricht. Das HTML kommt
 * maskiert aus `preview/markdown.ts`; der Inhalt ist nicht vertrauenswürdig.
 */
import ExternalImage from './ExternalImage.vue'
import CodeBlockTools from './CodeBlockTools.vue'
import { useDocumentBlocks } from '../../composables/use-document-blocks'
import TableTools from './TableTools.vue'
import WikiIssue from './WikiIssue.vue'
import ContextMenu from '../ui/ContextMenu.vue'
import { useDocumentImages } from '../../composables/use-document-images'
import { useDocumentLinks } from '../../composables/use-document-links'
import { useMessages } from '../../composables/use-i18n'
import { useWikiLinks } from '../../composables/use-wiki-links'
import { patchMarkdown } from '../../preview/markdown-patch'
import type { DocumentImage } from '../../preview/document-image'
import { computed, watch, useTemplateRef, onBeforeUpdate, defineAsyncComponent, shallowRef, nextTick } from 'vue'
import { markdownFeatures, type MarkdownContext } from '../../preview/markdown-profile'
import { api } from '../../app/api'
import { followLinkAction } from '../../preview/link'

defineOptions({ inheritAttrs: false })
const t = useMessages()
const props = defineProps<{
  html: string
  context: MarkdownContext
}>()
const features = computed(() => markdownFeatures(props.context))

const { follow, menu, failed, close, openWiki } = useDocumentLinks(() => props.context)

const article = useTemplateRef<HTMLElement>('article')
// Vue setzt nur die erste Fassung. Im selben Dokument bleiben unveränderte Blöcke stehen.
const initial = props.html
let shown = initial
let path = props.context.path
const markup = computed(() => (props.context.profile === 'file' ? initial : props.html))
onBeforeUpdate(() => {
  const root = article.value
  if (!root || props.context.profile !== 'file' || shown === props.html) return
  if (path === props.context.path) patchMarkdown(root, shown, props.html)
  else root.innerHTML = props.html
  path = props.context.path
  shown = props.html
})
const { images, remote } = useDocumentImages(article, props)
const ImageViewer = defineAsyncComponent(() => import('./ImageViewer.vue'))
const opened = shallowRef<DocumentImage>()
const gallery = computed(() =>
  [...images.value].sort((a, b) =>
    a.element.compareDocumentPosition(b.element) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1
  )
)
function viewImage(event: Event) {
  const node = (event.target as Element).closest<HTMLElement>('.document-image')
  if (!node) return false
  const image = images.value.find((item) => item.element.parentElement === node)
  if (!image) return false
  event.preventDefault()
  event.stopPropagation()
  node.focus({ preventScroll: true })
  opened.value = image
  return true
}
function closeImage() {
  const target = opened.value?.element.parentElement
  opened.value = undefined
  void nextTick(() => target?.focus({ preventScroll: true }))
}
const codeBlocks = useDocumentBlocks(article, props, 'markdown-code')
const tables = useDocumentBlocks(article, props, 'markdown-table')
const {
  problems,
  selected,
  failed: createFailed,
  incomplete,
  followWiki,
  choose,
  create
} = useWikiLinks(article, props, openWiki)

const overview = useTemplateRef<HTMLElement>('overview')
watch(
  selected,
  (key) => {
    if (!key) return
    const row = overview.value?.querySelector<HTMLElement>('.selected')
    row?.focus()
  },
  { flush: 'post' }
)

function keyboard(event: KeyboardEvent) {
  if (viewImage(event)) return
  const link = (event.target as Element).closest<HTMLElement>('a[data-wiki]')
  if (link) {
    event.preventDefault()
    link.click()
  }
}

// Ein Link darf das Fenster nie wegführen (`preview/link.ts`).
function followLink(event: MouseEvent): void {
  if (event.type === 'click' && viewImage(event)) return
  const link = (event.target as Element).closest('a')
  if (!link) return
  if (event.type === 'contextmenu') return follow(event, link, followWiki)
  const action = followLinkAction(link, event.type)
  if (!action.handled) return
  event.preventDefault()
  if (action.open) api.app.openExternal({ url: action.open })
  else follow(event, link, followWiki)
}
</script>

<template>
  <article
    ref="article"
    @keydown.enter="keyboard"
    @keydown.space="viewImage"
    v-bind="$attrs"
    class="markdown-view"
    :class="{ 'line-numbers': context.profile === 'chat' }"
    :data-profile="context.profile"
    :data-editable="features.editable"
    :data-local="features.local"
    @contextmenu="followLink"
    @click="followLink"
    @auxclick="followLink"
    v-html="markup"
  ></article>
  <ImageViewer v-if="opened" :images="gallery" :initial="opened" @close="closeImage" />
  <ExternalImage v-for="item in remote" :key="item.id" :item="item" />
  <CodeBlockTools v-for="block in codeBlocks" :key="block.id" :block="block.element" />
  <TableTools v-for="({ element }, index) in tables" :key="index" :block="element" />
  <details ref="overview" v-if="problems.length" class="wiki-issues" :open="!!selected">
    <summary>{{ t.files.markdown.issues }} ({{ problems.length }})</summary>
    <p v-if="incomplete">{{ t.files.markdown.incomplete }}</p>
    <p v-if="createFailed" role="alert">{{ t.files.markdown.createFailed }}</p>
    <WikiIssue
      v-for="[address, target] in problems"
      :key="address"
      :class="{ selected: selected === address }"
      :address="address"
      :target="target"
      :allow-create="!incomplete && context.profile === 'file'"
      @choose="choose"
      @create="create"
    />
  </details>
  <p v-if="failed" role="alert">{{ t.files.markdown.missingTarget }}</p>
  <Teleport v-if="menu" to="body"
    ><ContextMenu :items="menu.items" :label="menu.label" :x="menu.x" :y="menu.y" @close="close"
  /></Teleport>
</template>

<!-- Der externe Stil steht zuerst, damit auch Vites temporärer Deskriptor mit einem Stil ihn findet. -->
<style scoped src="./markdown-reader.css"></style>

<style scoped>
.wiki-issues {
  padding: 8px 12px;
  overflow-wrap: anywhere;
}
.markdown-view :deep(a[data-state]) {
  cursor: pointer;
}
.markdown-view :deep(a[data-wiki][data-state='unresolved']) {
  text-decoration: underline dashed;
  text-underline-offset: 3px;
}

.markdown-view {
  overflow-wrap: break-word;
  line-height: 1.6;
}

.markdown-view :deep(code) {
  font-family: var(--mono);
  font-size: var(--text-s);
}

.markdown-view :deep(a) {
  color: var(--accent);
}

/* Ohne Ziel: Diesem Link folgt die App nicht. */
.markdown-view :deep(a:not([href])) {
  text-decoration: underline dotted;
}

.markdown-view :deep(h1),
.markdown-view :deep(h2) {
  padding-bottom: 4px;
  border-bottom: 1px solid var(--line);
}

.markdown-view :deep(pre) {
  padding: 10px 12px;
  overflow: auto;
  background: var(--inset) !important;
  border-radius: var(--radius-m);
}

/* Die Nummern stehen im CSS, nicht im Text: Sie kommen nicht in die Zwischenablage. */
.line-numbers :deep(pre) {
  padding-left: 0;
}

.line-numbers :deep(pre code) {
  counter-reset: line;
}

/* Steht beim waagerechten Scrollen still; der Schatten deckt den Abstand zum Code. */
.line-numbers :deep(pre .line::before) {
  position: sticky;
  left: 0;
  display: inline-block;
  width: calc(var(--digits, 1) * 1ch);
  margin-right: 12px;
  padding: 0 8px 0 12px;
  color: var(--hidden);
  text-align: right;
  background: var(--inset);
  border-right: 1px solid var(--line);
  box-shadow: 12px 0 0 var(--inset);
  counter-increment: line;
  content: counter(line);
}

.markdown-view :deep(:not(pre) > code) {
  padding: 1px 4px;
  background: var(--hover);
  border-radius: var(--radius-s);
}

.markdown-view :deep(table) {
  width: 100%;
  border-collapse: collapse;
}

.markdown-view :deep(th),
.markdown-view :deep(td) {
  padding: 4px 10px;
  border: 1px solid var(--line);
  overflow-wrap: anywhere;
}

.markdown-view :deep(blockquote) {
  margin-left: 0;
  padding-left: 12px;
  color: var(--muted);
  border-left: 3px solid var(--line-strong);
}

/* Diagramme aus Mermaid-Blöcken; Pele färbt über diese Variablen. */
.markdown-view :deep(.diagram) {
  margin: 16px 0;
  padding: 16px;
  overflow-x: auto;
  text-align: center;
  background: var(--inset);
  border-radius: var(--radius-m);
}

.markdown-view :deep(.pele) {
  --pele-bg: var(--inset);
  --pele-fg: var(--text);
  --pele-muted: var(--muted);
  --pele-line: var(--hidden);
  --pele-surface: var(--surface);
  --pele-surface-alt: var(--hover);
  --pele-border: var(--line-strong);
  --pele-accent: var(--accent);
  --pele-font: var(--sans);
  --pele-font-mono: var(--mono);
  --pele-radius: 4px;
}

.markdown-view :deep(.diagram-error) {
  margin-top: -8px;
  color: var(--red);
  font-family: var(--mono);
  font-size: var(--text-s);
  white-space: pre-wrap;
}

/* Die Eigenschaften aus dem Kopf der Datei, nach dem Vorbild von Obsidian. */
.markdown-view :deep(.properties) {
  margin: 0 0 20px;
  padding-bottom: 12px;
  font-size: var(--text-m);
  line-height: 1.4;
  border-bottom: 1px solid var(--line);
}

.markdown-view :deep(.properties > summary) {
  display: flex;
  align-items: center;
  gap: 6px;
  width: fit-content;
  margin-bottom: 6px;
  color: var(--text);
  font-weight: 600;
  cursor: pointer;
  list-style: none;
  user-select: none;
}

.markdown-view :deep(.properties > summary::-webkit-details-marker) {
  display: none;
}

.markdown-view :deep(.properties > summary::before) {
  width: 0;
  height: 0;
  border-top: 4px solid transparent;
  border-bottom: 4px solid transparent;
  border-left: 5px solid var(--hidden);
  transition: transform 0.1s;
  content: '';
}

.markdown-view :deep(.properties[open] > summary::before) {
  transform: rotate(90deg);
}

@media (prefers-reduced-motion: reduce) {
  .markdown-view :deep(.properties > summary::before) {
    transition: none;
  }
}

.markdown-view :deep(.property-list) {
  display: grid;
  grid-template-columns: minmax(90px, max-content) minmax(0, 1fr);
}

.markdown-view :deep(.property) {
  display: contents;
}

.markdown-view :deep(.property-key),
.markdown-view :deep(.property-value) {
  min-height: 28px;
  padding: 4px 6px;
  box-sizing: border-box;
}

/* Beim Zeigen hebt sich die ganze Zeile ab, wie ein Feld. */
.markdown-view :deep(.property-key) {
  padding-right: 12px;
  border-radius: var(--radius-s) 0 0 var(--radius-s);
}

.markdown-view :deep(.property-value) {
  border-radius: 0 var(--radius-s) var(--radius-s) 0;
}

.markdown-view :deep(.property:hover > *) {
  background: var(--hover);
}

.markdown-view :deep(.property-key) {
  display: flex;
  align-items: center;
  gap: 8px;
  max-width: 22ch;
  color: var(--muted);
}

.markdown-view :deep(.property-key span) {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.markdown-view :deep(.property-key svg) {
  flex: none;
  width: 14px;
  height: 14px;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.5;
  stroke-linecap: round;
  stroke-linejoin: round;
  opacity: 0.8;
}

.markdown-view :deep(.property-value) {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px;
  color: var(--text);
  overflow-wrap: anywhere;
  white-space: pre-wrap;
}

.markdown-view :deep(.property-pill) {
  padding: 1px 8px;
  background: var(--hover);
  border: 1px solid var(--line);
  border-radius: var(--radius-l);
  white-space: normal;
}

.markdown-view :deep(.property-pill.tag) {
  color: var(--blue);
  background: var(--selected);
  border-color: transparent;
}

.markdown-view :deep(.property-pill.tag::before) {
  opacity: 0.6;
  content: '#';
}

.markdown-view :deep(.property-empty) {
  color: var(--hidden);
  font-style: italic;
}

.markdown-view :deep(.property-value input[type='checkbox']) {
  margin: 0;
  accent-color: var(--accent);
}

/* Aufgaben und Wahrheitswerte sind hier nur Anzeige: nicht blass wie gesperrte Felder (styles/fields.css). */
.markdown-view :deep(input[type='checkbox']:disabled) {
  opacity: 1;
}

.markdown-view :deep(.document-image[role='button']) {
  display: inline-block;
  max-width: 100%;
  cursor: zoom-in;
  outline-offset: 3px;
  border-radius: var(--radius-s);
}
.markdown-view :deep(.document-image img) {
  display: inline-block;
  max-width: 100%;
  height: auto;
  vertical-align: middle;
  border-radius: var(--radius-s);
}
.markdown-view :deep(.image-note) {
  padding: 1px 6px;
  color: var(--muted);
  font-size: var(--text-s);
  border: 1px dashed var(--line-strong);
  border-radius: var(--radius-s);
}
</style>
