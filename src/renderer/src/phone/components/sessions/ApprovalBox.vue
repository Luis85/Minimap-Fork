<script setup lang="ts">
/**
 * Eine Freigabe als ein Kasten am Platz des Eingabefelds (remote-control/235): der Satz, das Genaue und jede Antwort offen
 * als Zeile. Zuerst steht, was am wenigsten erlaubt; „Lauf anhalten“ steht getrennt darunter.
 */
import { computed, onMounted, useTemplateRef } from 'vue'
import { LoaderCircle, Square } from '@lucide/vue'
import type { RemoteRequest } from '../../../../../shared/remote'
import FoldedLines from '../../../components/ui/FoldedLines.vue'
import DiffTable from '../../../components/ui/DiffTable.vue'
import { useMessages } from '../../../composables/use-i18n'
import { askWords, heldWords } from '../../chat/ask-words'
import { changeSides, changeView } from '../../chat/change-view'
import { useRemoteText } from '../../composables/use-remote-text'
import ExactText from '../chat/ExactText.vue'
import ScreenDock from '../frame/ScreenDock.vue'

type Answer = 'approve' | 'approve-session' | 'all' | 'deny' | 'halt'
const props = defineProps<{
  request: RemoteRequest
  /** Nimmt gerade nichts an: eben erschienen oder unterwegs. */
  inert: boolean
  /** Diese Antwort ist unterwegs. */
  pressed: Answer | undefined
  /** So viele Anfragen warten dahinter. */
  more?: number
  /** Ob sich hier alles Weitere erlauben lässt. */
  allowable: boolean
  interruptible: boolean
}>()
defineEmits<{ answer: [answer: Answer] }>()
const t = useRemoteText()
const messages = useMessages()
const words = computed(() => askWords(props.request, t.value.approval))
const held = computed(() => heldWords(props.request, t.value.held))
/** Wie lange das einfache Ja gilt; bei einem Zweig, was dann geschieht. */
const once = computed(() => {
  const { begin, forChat, forProject } = t.value.approval
  const { kind } = props.request
  if (kind === 'branch') return begin
  if (kind === 'events') return forChat
  return kind === 'pages' ? forProject : t.value.approve
})
const ways = computed((): { answer: Answer; word: string }[] => {
  const { canApprove, forSession } = props.request
  return [
    ...(canApprove ? [{ answer: 'approve' as const, word: once.value }] : []),
    ...(canApprove && forSession ? [{ answer: 'approve-session' as const, word: t.value.approval.forChat }] : []),
    ...(canApprove && props.allowable ? [{ answer: 'all' as const, word: messages.value.nativeDecision.all }] : []),
    { answer: 'deny', word: t.value.deny }
  ]
})
const change = computed(() => {
  const { change: proposed, subject } = props.request
  return proposed && { path: subject, view: changeView(proposed), sides: changeSides(proposed) }
})
const box = useTemplateRef('box')
// Das Eingabefeld, in dem jemand schrieb, ist eben verschwunden: Sonst begänne die Tastatur wieder oben auf der Seite.
onMounted(() => {
  if (document.activeElement === document.body) box.value?.focus({ preventScroll: true })
})
</script>

<template>
  <ScreenDock>
    <section ref="box" class="approval" role="group" tabindex="-1" :aria-label="words.sentence">
      <h2>{{ words.sentence }}</h2>
      <p v-if="more" class="more">{{ t.approval.more(more) }}</p>
      <ExactText v-if="change" class="part" :label="t[request.kind]" code>
        <span class="path">{{ change.path }}</span>
        <DiffTable :view="change.view" :sides="change.sides" wrap />
      </ExactText>
      <ExactText
        v-else-if="words.exact"
        class="part"
        :label="words.exact.look === 'quote' ? t.approval.byAgent : t[request.kind]"
        :code="words.exact.look === 'code'"
        ><small v-if="words.exact.look === 'quote'">{{ t.approval.byAgent }}</small
        ><FoldedLines v-if="words.exact.look === 'note'" :text="words.exact.text" /><template v-else>{{
          words.exact.text
        }}</template></ExactText
      >
      <p v-if="held" class="held">{{ held }}</p>
      <div class="ways">
        <button
          v-for="(way, index) in ways"
          :key="way.answer"
          type="button"
          class="way"
          :class="{ first: !index && request.canApprove }"
          :disabled="inert"
          :aria-busy="pressed === way.answer"
          @click="$emit('answer', way.answer)"
        >
          {{ way.word }}
          <LoaderCircle
            v-if="pressed === way.answer"
            class="animate-spin motion-reduce:animate-none"
            aria-hidden="true"
          />
        </button>
      </div>
      <button v-if="interruptible" type="button" class="way halt" :disabled="inert" @click="$emit('answer', 'halt')">
        {{ t.approval.halt }}<Square aria-hidden="true" />
      </button>
    </section>
  </ScreenDock>
</template>

<style scoped>
/* So breit wie das Eingabefeld beim Schreiben, mit derselben feinen Linie. */
.approval {
  display: flex;
  flex: 1 1 100%;
  flex-direction: column;
  box-sizing: border-box;
  min-width: 0;
  max-height: calc(var(--visible-height, 100dvh) * 0.75 - 12px);
  margin-inline: -4px;
  overflow: hidden auto;
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: 26px;
  outline: none;
}

h2 {
  flex: none;
  margin: 0;
  padding: 14px 16px 0;
  font-size: var(--text-l);
  font-weight: 650;
  line-height: 1.35;
  overflow-wrap: anywhere;
}

.part {
  flex: 0 1 auto;
  min-height: 62px;
  margin: 10px 14px 0;
}

.more {
  flex: none;
  margin: 2px 16px 0;
  color: var(--muted);
  font-size: var(--text-m);
}

.held {
  flex: none;
  margin: 10px 16px 0;
  overflow-wrap: anywhere;
}

.path {
  display: block;
  margin: 0 -12px 6px;
  padding: 0 12px 6px;
  color: var(--muted);
  border-bottom: 1px solid var(--line);
}

small {
  display: block;
  color: var(--muted);
  font-size: var(--text-s);
}

.ways {
  display: grid;
  flex: none;
  margin-top: 12px;
}

.way {
  display: flex;
  gap: 12px;
  align-items: center;
  justify-content: space-between;
  min-height: 46px;
  padding: 0 16px;
  color: var(--text);
  font: inherit;
  text-align: left;
  background: none;
  border: 0;
  border-top: 1px solid var(--line);
  cursor: pointer;
}

.way:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: -3px;
}

.way:disabled {
  opacity: 0.6;
  cursor: default;
}

.way.first {
  color: var(--accent);
  font-weight: 650;
}

/* Was gewählt ist, steht deutlich da, während es unterwegs ist. */
.way[aria-busy='true'] {
  font-weight: 650;
  opacity: 1;
  background: var(--hover);
}

/* Die Lücke trennt es von dem, was mehr erlaubt. */
.way.halt {
  flex: none;
  color: var(--red);
  border-top: 8px solid var(--base);
}

.way svg {
  width: 16px;
  height: 16px;
}

/* Quer reicht die Höhe nicht für eine Zeile je Antwort. */
:global(:root[data-short='true'] .remote .approval .ways) {
  grid-template-columns: 1fr 1fr;
}
</style>
