<script setup lang="ts">
/**
 * Der vertrauenswürdige App-Rahmen einer Custom-Seite (agent-driven-interactions/04,
 * bedienung.md, Q53): Kopf mit Titel, Herkunft, Statuswort und Fassung, in der
 * Mitte die Seite des Agenten als eigener Gast, im Fuß Antwortvorschau und
 * Aktionen. Was die Seite meldet, ist nur ein Entwurf; erst „Senden“ im Rahmen
 * schickt ihn. Über der Fläche des Gastes liegt nichts aus der App: Die native
 * Ansicht des Gastes stünde darüber.
 */
import { computed, nextTick, ref, useTemplateRef, watch } from 'vue'
import { OWN_ANSWER_MAX } from '../../../../shared/contract/interactions'
import { shownInFrame, type FrameItem } from '../../../../shared/interactions/frame'
import { api } from '../../app/api'
import { useMessages } from '../../composables/use-i18n'
import { useGuestBounds } from '../../composables/use-guest-bounds'
import { useInteractionGuest } from '../../composables/use-interaction-guest'
import { appShortcut } from '../../app/shortcut'
import { awaitsUser, previewOf, problemWordOf, statusWordOf, technicalOf } from '../../interactions/frame-words'
import { titleOf } from '../../sessions/status'
import { useInteractionsStore } from '../../stores/interactions'
import { useSessionsStore } from '../../stores/sessions'
import AppIcon from '../ui/AppIcon.vue'
import LoadingNotice from '../ui/LoadingNotice.vue'

const props = defineProps<{ item: FrameItem; hidden?: boolean }>()
/** `later`: „Später“ klappt den Rahmen ein; die Frage bleibt offen und zählt weiter (bedienung.md). */
defineEmits<{ later: [] }>()

const t = useMessages()
const store = useInteractionsStore()
const sessions = useSessionsStore()
const frame = useTemplateRef<HTMLElement>('frame')
const title = useTemplateRef<HTMLElement>('title')
const surface = useTemplateRef<HTMLElement>('surface')
const ownField = useTemplateRef<HTMLTextAreaElement>('ownField')
const ownButton = useTemplateRef<HTMLButtonElement>('ownButton')
const reopenButton = useTemplateRef<HTMLButtonElement>('reopenButton')

const {
  tabId,
  failure: guestFailure,
  open: openGuest,
  lose: loseGuest
} = useInteractionGuest(
  () => props.item.interactionId,
  () => props.item.version
)
const writing = ref(false)
const ownText = ref('')
/** Ob die technischen Daten der Vorschau aufgeklappt sind. */
const showTechnical = ref(false)
let generation = 0

const session = computed(() => sessions.sessions?.find((row) => row.id === props.item.sessionId))
const sessionName = computed(() => (session.value ? titleOf(session.value) : t.value.interactions.unknownSession))
const sessionIcon = computed(() => session.value && (session.value.kind === 'native' ? 'chat' : 'terminal'))
/** Der Adressat der Antwort: die Session mit ihrem Namen, ohne bekannte Session Claude (bedienung.md). */
const recipient = computed(() => t.value.interactions.recipient(session.value && titleOf(session.value)))
const busy = computed(() => store.sending === props.item.interactionId)
const open = computed(() => props.item.state === 'pending')
const statusWord = computed(() => statusWordOf(props.item, t.value.interactions))
/** Bernstein nur, solange die Frage auf den Nutzer wartet (Farbe ist Zustand, DESIGN.md). */
const waiting = computed(() => awaitsUser(props.item))
const problem = computed(() => store.problems[props.item.interactionId])
/** Der Gast liegt in einem anderen Fenster: Dort öffnete jemand dieselbe Frage. */
const elsewhere = computed(() => problem.value === 'unauthorized' || props.item.shownHere === false)
/** Lädt: Der Gast öffnet noch, oder sein Dokument ist nicht fertig; solange bleibt seine Ansicht weg. */
const loading = computed(() => tabId.value === undefined || (tabId.value !== false && props.item.guestReady === false))
/** Die Hauptaktion mit der Beschriftung, die der Agent vorschlägt (Q54), sonst „Senden“. */
const mainLabel = computed(() => props.item.mainAction || t.value.interactions.send)
/** Die Folgeaktion, die der Gast vorschlägt, als Vorschau: Aktion und Felder. */
const request = computed(() => {
  const proposal = open.value ? props.item.proposal : undefined
  if (!proposal) return undefined
  const { field, listed } = t.value.interactions
  return listed([proposal.action, ...Object.entries(proposal.data).map(([name, value]) => field(name, String(value)))])
})
const heading = computed(() => t.value.interactions.questionName(props.item.title, props.item.question.text))
/** Der Fragetext unter dem Titel; ohne Titel steht er schon als Überschrift da. */
const subline = computed(() => (props.item.title ? props.item.question.text : undefined))
/** Der eigene Text, solange er geschrieben wird; er ersetzt in der Vorschau die Auswahl. */
const own = computed(() => (writing.value && open.value ? ownText.value : undefined))
const preview = computed(() => previewOf(props.item, t.value.interactions, own.value))
const technical = computed(() => (open.value ? technicalOf(props.item, own.value) : undefined))
/** Strg+Enter bzw. Cmd+Enter für die Hauptaktion (bedienung.md), als Wort und für Vorleser. */
const mainKey = computed(() => t.value.interactions.mainKey[appShortcut.modifier === 'metaKey' ? 'mac' : 'other'])
const ariaKey = appShortcut.modifier === 'metaKey' ? 'Meta+Enter' : 'Control+Enter'
/** Gesperrt, solange eine Aktion läuft oder ein anderes Fenster die Frage zeigt; „Später“ und „Hier öffnen“ bleiben. */
const locked = computed(() => busy.value || elsewhere.value)
const canSend = computed(() => !locked.value && Boolean(props.item.draft))
const canSendOwn = computed(() => !locked.value && Boolean(ownText.value.trim()))

useGuestBounds(
  surface,
  () => tabId.value || undefined,
  () => !props.hidden && !loading.value,
  () => ++generation,
  () => undefined,
  ({ tabId: _tab, ...bounds }) => api.interactions.reportBounds({ interactionId: props.item.interactionId, ...bounds })
)

watch(elsewhere, async (lost) => {
  if (!lost) return
  loseGuest()
  // Lag der Fokus auf einem Knopf, der jetzt gesperrt ist, geht er zu „Hier öffnen“.
  const active = document.activeElement
  if (!(active instanceof HTMLButtonElement) || !frame.value?.contains(active)) return
  await nextTick()
  if (active.disabled || !active.isConnected) reopenButton.value?.focus()
})
// Wieder hier offen (etwa nach einem Wechsel der Frage): Das alte „In anderem Fenster“ gilt nicht mehr.
watch(tabId, (id) => id && elsewhere.value && store.forget(props.item.interactionId))

/** Holt den Gast zurück in dieses Fenster. */
function reopen(): void {
  store.forget(props.item.interactionId)
  void openGuest()
}

/**
 * Setzt den Fokus nach einer Aktion, wenn er im Rahmen lag oder mit einem
 * verschwundenen Knopf verloren ging: auf `preferred`, sonst „Eigene Antwort“,
 * sonst die Überschrift.
 */
async function settleFocus(preferred?: HTMLButtonElement | null): Promise<void> {
  await nextTick()
  const active = document.activeElement
  if (active && active !== document.body && !frame.value?.contains(active)) return
  const button = [preferred, ownButton.value].find((each) => each?.isConnected && !each.disabled)
  ;(button ?? title.value)?.focus()
}

async function act(action: 'send' | 'decline' | 'confirm', event: Event): Promise<void> {
  // `currentTarget` gilt nur, solange das Ereignis läuft.
  const button = event.currentTarget instanceof HTMLButtonElement ? event.currentTarget : undefined
  await (action === 'confirm' ? store.confirm(props.item) : store.act(props.item, action))
  await settleFocus(button)
}

async function startOwn(): Promise<void> {
  writing.value = true
  await nextTick()
  ownField.value?.focus()
}

function cancelOwn(): void {
  writing.value = false
  ownText.value = ''
  void settleFocus()
}

async function sendOwn(): Promise<void> {
  const text = ownText.value.trim()
  if (!text || locked.value) return
  if (await store.act(props.item, 'own', text)) cancelOwn()
}

/** Strg/Cmd+Enter im Rahmen: beim Schreiben die eigene Antwort, sonst die Hauptaktion; nie während einer Komposition. */
function mainShortcut(event: KeyboardEvent): void {
  if (event.isComposing || !event[appShortcut.modifier] || !open.value) return
  event.preventDefault()
  if (writing.value) void sendOwn()
  else if (canSend.value) void act('send', event)
}
</script>

<template>
  <section ref="frame" class="frame" :aria-labelledby="`frame-${item.interactionId}`" @keydown.enter="mainShortcut">
    <header class="frame-head">
      <div class="head-main">
        <h2 :id="`frame-${item.interactionId}`" ref="title" class="frame-title" tabindex="-1">{{ heading }}</h2>
        <p class="frame-meta">
          <span class="visually-hidden">{{ t.interactions.labelled(t.interactions.origin) }}</span>
          <span class="origin" data-test="origin"
            ><AppIcon v-if="sessionIcon" :name="sessionIcon" class="small" />{{ sessionName }}</span
          >
          <span
            class="status-badge status-label status-word"
            :class="{ 'status-needs-you': waiting }"
            role="status"
            data-test="status-word"
            ><span v-if="waiting" class="status-dot" aria-hidden="true" />{{ statusWord }}</span
          >
        </p>
      </div>
      <span class="frame-version">{{ t.interactions.version(item.version) }}</span>
    </header>
    <p v-if="subline" class="frame-question">{{ subline }}</p>

    <div ref="surface" class="frame-surface" role="region" :aria-label="t.interactions.page">
      <div v-if="loading" class="surface-notice">
        <LoadingNotice :label="t.interactions.pageLoading" />
      </div>
      <div v-else-if="tabId === false" class="surface-notice">
        <p class="notice">
          {{ elsewhere ? t.interactions.elsewhere : (guestFailure?.message ?? t.interactions.pageUnavailable) }}
        </p>
        <button ref="reopenButton" type="button" class="button" data-test="reopen" @click="reopen">
          {{ elsewhere ? t.interactions.reopen : t.interactions.reload }}
        </button>
      </div>
    </div>

    <footer class="frame-foot">
      <div class="preview" :aria-label="t.interactions.preview" role="group">
        <span class="preview-label" data-test="recipient">{{ recipient }}</span>
        <span class="preview-value" :data-test="preview.test">{{ preview.text }}</span>
        <span v-if="problem" class="problem" role="alert">{{ problemWordOf(problem, t.interactions) }}</span>
      </div>
      <div v-if="request" class="preview" :aria-label="t.interactions.request" role="group">
        <span class="preview-label">{{ t.interactions.request }}</span>
        <span class="preview-value" data-test="request">{{ request }}</span>
        <button type="button" class="button" :disabled="locked" data-test="confirm" @click="act('confirm', $event)">
          {{ t.interactions.confirm }}
        </button>
      </div>
      <pre
        v-if="showTechnical && technical"
        :id="`technical-${item.interactionId}`"
        class="technical"
        :aria-label="t.interactions.technical"
        data-test="technical"
        >{{ technical }}</pre>

      <form v-if="writing && open" class="own" @submit.prevent="sendOwn" @keydown.esc.prevent="cancelOwn">
        <label class="own-label" :for="`own-${item.interactionId}`">{{ t.interactions.own }}</label>
        <textarea
          :id="`own-${item.interactionId}`"
          ref="ownField"
          v-model="ownText"
          class="own-field"
          rows="2"
          :maxlength="OWN_ANSWER_MAX"
        />
        <div class="actions">
          <button type="button" class="button quiet" @click="cancelOwn">{{ t.interactions.cancel }}</button>
          <button
            type="button"
            class="button"
            :disabled="!technical"
            :aria-expanded="showTechnical"
            :aria-controls="`technical-${item.interactionId}`"
            @click="showTechnical = !showTechnical"
          >
            {{ t.interactions.showPreview }}
          </button>
          <button type="submit" class="button primary" :disabled="!canSendOwn" :aria-keyshortcuts="ariaKey">
            {{ t.interactions.sendOwn }} <kbd aria-hidden="true">{{ mainKey }}</kbd>
          </button>
        </div>
      </form>
      <div v-else-if="open" class="actions">
        <button type="button" class="button quiet" @click="$emit('later')">{{ t.interactions.later }}</button>
        <button type="button" class="button quiet" :disabled="locked" @click="act('decline', $event)">
          {{ t.interactions.decline }}
        </button>
        <button ref="ownButton" type="button" class="button" :disabled="locked" @click="startOwn">
          {{ t.interactions.own }}
        </button>
        <button
          type="button"
          class="button"
          :disabled="!technical"
          :aria-expanded="showTechnical"
          :aria-controls="`technical-${item.interactionId}`"
          @click="showTechnical = !showTechnical"
        >
          {{ t.interactions.showPreview }}
        </button>
        <button
          type="button"
          class="button primary"
          :disabled="!canSend"
          :aria-keyshortcuts="ariaKey"
          data-test="send"
          @click="act('send', $event)"
        >
          <span data-test="main-label">{{ mainLabel }}</span> <kbd aria-hidden="true">{{ mainKey }}</kbd>
        </button>
      </div>
      <p v-else-if="shownInFrame(item)" class="notice">{{ t.interactions.sent }}</p>
    </footer>
  </section>
</template>

<style scoped>
.frame {
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-height: 0;
  height: 100%;
}

.frame-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}

.head-main {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}

.frame-title {
  margin: 0;
  font-size: var(--text-l);
  overflow-wrap: anywhere;
}

.frame-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 10px;
  margin: 0;
  color: var(--muted);
  font-size: var(--text-s);
}

.origin {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  min-width: 0;
  overflow-wrap: anywhere;
}

/* Das Statuswort als Plakette; Bernstein nur, solange die Frage auf den Nutzer wartet. */
.status-badge {
  padding: 1px 8px;
  color: var(--status-color, var(--text));
  border: 1px solid var(--line);
  border-radius: var(--radius-round);
}

.status-badge.status-needs-you {
  background: var(--amber-bg);
  border-color: var(--amber-line-strong);
}

.frame-version {
  flex: none;
  color: var(--muted);
}

.frame-question {
  margin: 0;
  color: var(--muted);
  overflow-wrap: anywhere;
}

/* Die Fläche des Gastes: Die native Ansicht liegt genau darüber. */
.frame-surface {
  flex: 1;
  /* Eine Größe, kein Abstand: genug Höhe für eine Seite, auch wenn die Seite „Entscheidungen“ wenig Platz lässt. */
  min-height: 240px;
  border: 1px solid var(--line);
  border-radius: var(--radius-m);
}

.frame-foot {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px 14px;
}

.preview {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 8px;
  min-width: 0;
}

.preview-label {
  color: var(--muted);
}

/* Eine lange eigene Antwort steht ganz im Feld darunter; die Vorschau nimmt höchstens zwei Zeilen. */
.preview-value {
  display: -webkit-box;
  overflow: hidden;
  overflow-wrap: anywhere;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}

.problem {
  color: var(--red);
}

.technical {
  width: 100%;
  max-height: 160px;
  margin: 0;
  padding: 8px;
  overflow: auto;
  font-size: var(--text-s);
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  background: var(--inset);
  border-radius: var(--radius-m);
}

.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.own {
  display: flex;
  flex-direction: column;
  gap: 8px;
  width: 100%;
}

.own-field {
  width: 100%;
  box-sizing: border-box;
  resize: vertical;
}

/* Farbe und Umbruch aus `.page .notice` (styles/pages.css); in den Zeilen des Rahmens ohne Abstand darunter. */
.notice {
  margin: 0;
}

/* Solange kein Gast über der Fläche liegt: Laden oder der Weg zurück, mittig. */
.surface-notice {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  height: 100%;
}
</style>
