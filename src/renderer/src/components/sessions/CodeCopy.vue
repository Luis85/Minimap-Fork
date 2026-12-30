<script setup lang="ts">
/**
 * Ein Knopf zum Kopieren an jedem Codeblock einer Antwort, im Chat der App und auf der Handyseite. Er steht oben rechts
 * im Block; kopiert wird der Code ohne Zeilennummern, so wie er dasteht. Ohne `api`: Den Weg in die Zwischenablage gibt
 * `write` vor.
 */
import { computed, onBeforeUnmount, ref, shallowRef, watch } from 'vue'
import { Check, Copy } from '@lucide/vue'
import { useMessages } from '../../composables/use-i18n'

const props = defineProps<{
  /** Die dargestellte Antwort. */
  root: HTMLElement | null
  html: string
  /** Der Text wächst noch: Ein Block an seinem Ende ist vielleicht erst halb da und bekommt nur den Platz für den Knopf. */
  grows?: boolean
  /** Schreibt in die Zwischenablage; `false`, wenn es nicht ging. */
  write: (text: string) => Promise<boolean>
}>()
const messages = useMessages()
const t = computed(() => messages.value.codeBlocks)
type Block = { id: number; pre: HTMLPreElement; host: HTMLElement }
const blocks = shallowRef<Block[]>([])
const feedback = ref<{ id: number; result: 'copied' | 'failed' }>()
let serial = 0
let timer: ReturnType<typeof setTimeout> | undefined

/** Legt um jeden Block einen Rahmen mit Platz für den Knopf; schon gerahmte bleiben. */
function frame(pre: HTMLPreElement): HTMLElement {
  const parent = pre.parentElement
  const known = parent?.classList.contains('chat-code')
    ? parent.querySelector<HTMLElement>(':scope > .chat-code-copy')
    : null
  if (known) return known
  const wrapper = document.createElement('div')
  wrapper.className = 'chat-code'
  const host = document.createElement('div')
  host.className = 'chat-code-copy'
  pre.before(wrapper)
  wrapper.append(pre, host)
  return host
}

/** Ob nach dem Block noch etwas steht. */
function followed(pre: HTMLElement, root: HTMLElement): boolean {
  const own = pre.parentElement?.classList.contains('chat-code') ? pre.parentElement : pre
  for (let at: HTMLElement | null = own; at && at !== root; at = at.parentElement)
    if (at.nextElementSibling) return true
  return false
}

watch(
  [() => props.root, () => props.html, () => props.grows],
  ([root]) => {
    const all = Array.from(root?.querySelectorAll<HTMLPreElement>('pre') ?? [])
    // Den Rahmen bekommt jeder gleich, sonst änderte der Block mit dem Knopf seine Breite (remote-control/218).
    const framed = all.map((pre) => ({ pre, host: frame(pre) }))
    const found = props.grows && root ? framed.filter(({ pre }) => followed(pre, root)) : framed
    const previous = new Map(blocks.value.map((block) => [block.pre, block]))
    blocks.value = found.map(({ pre, host }) => {
      const known = previous.get(pre)
      return known?.host === host ? known : { id: ++serial, pre, host }
    })
  },
  { flush: 'post' }
)
onBeforeUnmount(() => clearTimeout(timer))

async function copy(block: Block) {
  const text = block.pre.querySelector('code')?.textContent ?? block.pre.textContent ?? ''
  feedback.value = { id: block.id, result: (await props.write(text)) ? 'copied' : 'failed' }
  clearTimeout(timer)
  timer = setTimeout(() => {
    feedback.value = undefined
  }, 2000)
}
const label = (block: Block) => (feedback.value?.id === block.id ? t.value[feedback.value.result] : t.value.copy)
</script>
<template>
  <Teleport v-for="block in blocks" :key="block.id" :to="block.host">
    <button
      class="icon-button"
      type="button"
      :aria-label="label(block)"
      :title="label(block)"
      :data-state="feedback?.id === block.id ? feedback.result : undefined"
      @click="copy(block)"
    >
      <Check v-if="feedback?.id === block.id && feedback.result === 'copied'" aria-hidden="true" />
      <Copy v-else aria-hidden="true" />
    </button>
    <span
      :class="feedback?.id === block.id && feedback.result === 'failed' ? 'failed' : 'visually-hidden'"
      role="status"
      >{{ feedback?.id === block.id ? label(block) : '' }}</span
    >
  </Teleport>
</template>

<style scoped>
/* Nur das Scheitern steht als Wort da; das Gelingen zeigt der Haken. */
.failed {
  position: absolute;
  top: 50%;
  right: 100%;
  z-index: 1;
  padding: 2px 8px;
  color: var(--red);
  font-family: var(--sans);
  font-size: var(--text-s);
  line-height: 1.5;
  white-space: nowrap;
  background: var(--surface);
  border: 1px solid var(--line-strong);
  border-radius: var(--radius-s);
  transform: translateY(-50%);
}
</style>
