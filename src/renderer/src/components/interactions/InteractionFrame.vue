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
import type { FrameItem } from '../../../../shared/interactions/frame'
import { shownInFrame } from '../../../../shared/interactions/frame'
import { api } from '../../app/api'
import { useMessages } from '../../composables/use-i18n'
import { useGuestBounds } from '../../composables/use-guest-bounds'
import { useInteractionGuest } from '../../composables/use-interaction-guest'
import { problemWordOf, statusWordOf } from '../../interactions/frame-words'
import { titleOf } from '../../sessions/status'
import { useEnvironmentStore } from '../../stores/environment'
import { useInteractionsStore } from '../../stores/interactions'
import { useSessionsStore } from '../../stores/sessions'
import LoadingNotice from '../ui/LoadingNotice.vue'

const props = defineProps<{ item: FrameItem; hidden?: boolean }>()
/** `later`: „Später“ klappt den Rahmen ein; die Frage bleibt offen und zählt weiter (bedienung.md). */
defineEmits<{ later: [] }>()

const t = useMessages()
const store = useInteractionsStore()
const sessions = useSessionsStore()
const environment = useEnvironmentStore()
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
let generation = 0

const session = computed(() => sessions.sessions?.find((row) => row.id === props.item.sessionId))
const sessionName = computed(() => (session.value ? titleOf(session.value) : t.value.interactions.unknownSession))
const environmentName = computed(() => environment.environment?.name ?? '')
const busy = computed(() => store.sending === props.item.interactionId)
const open = computed(() => props.item.state === 'pending')
const draftLabel = computed(() => props.item.question.options.find((option) => option.id === props.item.draft)?.label)
const sentLabel = computed(() => {
  const sent = props.item.sent
  if (!sent) return undefined
  if (sent.kind === 'declined') return t.value.interactions.state.declined
  if (sent.kind === 'custom_answer') return sent.text
  return props.item.question.options.find((option) => option.id === sent.optionId)?.label
})
const statusWord = computed(() => statusWordOf(props.item, t.value.interactions))
const problem = computed(() => store.problems[props.item.interactionId])
/** Der Gast liegt in einem anderen Fenster: Dort öffnete jemand dieselbe Frage. */
const elsewhere = computed(() => problem.value === 'unauthorized' || props.item.shownHere === false)
/** Die Hauptaktion mit der Beschriftung, die der Agent vorschlägt (Q54), sonst „Senden“. */
/** Lädt: Der Gast öffnet noch, oder sein Dokument ist nicht fertig; solange bleibt seine Ansicht weg. */
const loading = computed(() => tabId.value === undefined || (tabId.value !== false && props.item.guestReady === false))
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
/** Die Antwortvorschau im Fuß: der Entwurf einer offenen Frage, sonst die gesendete Antwort mit ihrer Zustellung. */
const preview = computed(() => {
  const { sent, draft } = props.item
  if (open.value && draft) return { test: 'draft', text: draftLabel.value }
  if (sent)
    return {
      test: 'sent-answer',
      text: t.value.interactions.sentAnswer(sentLabel.value ?? '', t.value.interactions.delivery[sent.delivery])
    }
  return { test: 'draft', text: draftLabel.value ?? t.value.interactions.noSelection }
})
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
  if (!ownText.value.trim()) return
  if (await store.act(props.item, 'own', ownText.value)) cancelOwn()
}
</script>

<template>
  <section ref="frame" class="frame" :aria-labelledby="`frame-${item.interactionId}`">
    <header class="frame-head">
      <h2 :id="`frame-${item.interactionId}`" ref="title" class="frame-title" tabindex="-1">{{ heading }}</h2>
      <p class="frame-meta">
        <span class="visually-hidden">{{ t.interactions.labelled(t.interactions.origin) }}</span>
        <span>{{ t.interactions.session(sessionName) }}</span>
        <span v-if="environmentName">{{ t.interactions.environment(environmentName) }}</span>
        <span>{{ t.interactions.version(item.version) }}</span>
        <span class="status-word" role="status" data-test="status-word">{{ statusWord }}</span>
      </p>
      <p v-if="subline" class="frame-question">{{ subline }}</p>
    </header>

    <div ref="surface" class="frame-surface" role="region" :aria-label="t.interactions.page">
      <div v-if="loading" class="surface-notice">
        <LoadingNotice :label="t.interactions.pageLoading" />
      </div>
      <div v-else-if="tabId === false" class="surface-notice">
        <p class="notice">
          {{ elsewhere ? t.interactions.elsewhere : (guestFailure?.message ?? t.interactions.pageUnavailable) }}
        </p>
        <button ref="reopenButton" type="button" class="button" data-test="reopen" @click="reopen">
          {{ t.interactions.reopen }}
        </button>
      </div>
    </div>

    <footer class="frame-foot">
      <div class="preview" :aria-label="t.interactions.preview" role="group">
        <span class="preview-label">{{ t.interactions.recipient }}</span>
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
          <button type="submit" class="button primary" :disabled="!canSendOwn">
            {{ t.interactions.sendOwn }}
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
        <button type="button" class="button primary" :disabled="!canSend" data-test="send" @click="act('send', $event)">
          {{ mainLabel }}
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
  flex-direction: column;
  gap: 4px;
}

.frame-title {
  margin: 0;
  font-size: var(--text-l);
  overflow-wrap: anywhere;
}

.frame-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 12px;
  margin: 0;
  color: var(--muted);
}

.status-word {
  color: var(--text);
  font-weight: 600;
}

.frame-question {
  margin: 0;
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

.preview-value {
  overflow-wrap: anywhere;
}

.problem {
  color: var(--red);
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
