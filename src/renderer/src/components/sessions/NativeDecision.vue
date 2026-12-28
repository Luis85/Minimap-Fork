<script setup lang="ts">
import { useShownSurface } from '../../composables/use-shown-surface'
import { shownRequest } from '../../sessions/shown-native-paths'
import { computed, ref, watch, useId, useTemplateRef } from 'vue'
import { openRequests, type NativeSnapshot } from '../../../../shared/sessions/native-session'
import type { NativeReason } from '../../../../shared/sessions/native-values'
import { grantFor, lastingAsk } from '../../../../shared/sessions/native-grants'
import { useOverlaysStore } from '../../stores/overlays'
import { useMessages } from '../../composables/use-i18n'
import { useNativeDecisions } from '../../stores/native-decisions'
import type { MenuItem } from '../../menus/menu-items'
import MenuArrow from '../ui/MenuArrow.vue'
import NativeQuestionInput from './NativeQuestionInput.vue'

const props = defineProps<{ snapshot: NativeSnapshot }>()
const store = useNativeDecisions()
const t = useMessages()
const active = computed(() => (props.snapshot.phase === 'active' ? props.snapshot : undefined))
const request = computed(() => active.value && openRequests(active.value)[0])
const binding = computed(() => JSON.stringify([active.value?.sessionId, active.value?.runId, request.value]))
const text = ref('')
const card = useTemplateRef('card')
const overlays = useOverlaysStore()
const expired = ref(false)
const sent = ref(false)
const failure = ref<NativeReason>()
const locked = computed(() => sent.value || expired.value)
const question = computed(() => request.value?.kind === 'question')
// Der Zweig arbeitet in einem eigenen Ordner; seine Aufgabe ist Text, kein Code (remote-control/211).
const branch = computed(() => request.value?.kind === 'branch')
// Das Abonnieren gilt für den ganzen Chat (remote-control/138), Berichte für alle Chats des Projekts (143).
const lasting = computed(() => !!request.value && lastingAsk(request.value.kind))
/** Ihre Aufgabe ist Text, kein Code, und gehört zu keinem Ordner. */
const prose = computed(() => branch.value || lasting.value)
const command = computed(() => request.value?.kind === 'command')
// Ein Werkzeug der Schleife (ollama-integration/10): `subject` ist „Name\n{JSON}“; Name als Überschrift, Eingabe als Code.
const toolCall = computed(() => {
  const item = request.value
  if (item?.kind !== 'tool') return undefined
  const [first = '', ...input] = item.subject.split('\n')
  return { name: item.tool ?? first, input: input.join('\n') }
})
const subject = computed(() => (toolCall.value ? toolCall.value.input || '{}' : request.value?.subject))
const warningId = useId()
const folder = computed(() => active.value?.config.cwd)
useShownSurface(() => request.value && shownRequest(folder.value, request.value, active.value?.providerId))
const primary = computed(() => {
  if (question.value) return { decision: 'reply' as const, disabled: locked.value || !text.value.trim() }
  if (command.value && !active.value?.config.shell) return undefined
  if (active.value?.config.profile === 'approval' || branch.value || lasting.value)
    return { decision: 'approve' as const, disabled: locked.value }
  return undefined
})
/** Was auf dem Knopf steht, der zustimmt. */
const consent = computed(() => {
  const words = t.value.nativeDecision
  if (lasting.value) return words[request.value?.kind === 'events' ? 'session' : 'allow']
  return primary.value && words[primary.value.decision]
})
// „Für diese Session erlauben“ nur neben „Einmal erlauben“ und nur, wo die Anfrage eine Erlaubnis kennt (G3).
// Ein Werkzeug je Name (ollama-integration/11): Der Hinweis nennt, für welches die Erlaubnis gilt.
const grant = computed(() =>
  primary.value?.decision === 'approve' && request.value ? grantFor(request.value) : undefined
)
/** Was mehr erlaubt als diese eine Aktion, im Menü am Pfeil. */
const wider = computed<MenuItem[]>(() => {
  if (primary.value?.decision !== 'approve' || lasting.value) return []
  const { session, all } = t.value.nativeDecision
  const once = { id: 'approve-session', label: session, run: () => void decide('approve-session') }
  return [...(grant.value ? [once] : []), { id: 'allow-all', label: all, run: () => void allowAll() }]
})
const warning = computed(() => {
  const labels = t.value.nativeOptions
  if (lasting.value) return ''
  if (command.value) return grant.value ? `${labels.shellWarning} ${labels.commandScope}` : labels.shellWarning
  if (grant.value?.kind === 'tool') return labels.toolScope(grant.value.name)
  return grant.value ? labels.sessionScope : labels.single
})
const details = computed(() => {
  const config = active.value?.config
  const labels = t.value.nativeOptions
  if (!config) return ''
  const approval = config.shell ? labels.askFirst : labels.fileApproval
  const profile = config.profile === 'approval' ? approval : labels.profiles[config.profile]
  return [config.model, config.effort, profile].filter(Boolean).join(' · ')
})
const status = computed(() => {
  if (expired.value) return t.value.nativeOptions.expired
  if (failure.value === 'missing-folder') return t.value.nativeChat.folderMissing
  if (failure.value === 'folder-busy') return t.value.nativeChat.occupied
  if (failure.value) return t.value.nativeDecision.failed
  return sent.value ? t.value.nativeDecision.waiting : ''
})
function ignoreRepeat(event: KeyboardEvent) {
  if (event.repeat) event.preventDefault()
}
watch(
  binding,
  (_now, before, onCleanup) => {
    if (before && !overlays.covered) card.value?.focus()
    const deadline = request.value?.deadline
    expired.value = deadline !== undefined && deadline <= Date.now()
    if (deadline !== undefined && !expired.value && deadline - Date.now() < 2147483647) {
      const timer = setTimeout(() => {
        expired.value = true
      }, deadline - Date.now())
      onCleanup(() => clearTimeout(timer))
    }
    sent.value = false
    failure.value = undefined
    text.value = ''
  },
  { immediate: true, flush: 'post' }
)
async function decide(decision: 'reply' | 'approve' | 'approve-session' | 'deny') {
  const state = active.value
  const item = request.value
  if (!state || !item || locked.value) return
  if (item.deadline !== undefined && item.deadline <= Date.now()) {
    expired.value = true
    return
  }
  const { sessionId, runId } = state
  const { requestId, actionId, subject } = item
  const target = { sessionId, runId, requestId, actionId, subject }
  sent.value = true
  failure.value = undefined
  const key = binding.value
  const result = await store.answer(
    decision === 'reply' ? { ...target, decision, text: text.value } : { ...target, decision }
  )
  if (key !== binding.value || !('reason' in result)) return
  rejected(decision, result.reason)
}
async function allowAll() {
  const state = active.value
  if (!state || locked.value) return
  sent.value = true
  failure.value = undefined
  const key = binding.value
  const result = await store.allowAll(state.sessionId, true)
  if (key !== binding.value) return
  // Die Freigabe selbst erteilt der Hauptprozess; scheitert sie, bleibt die Karte bedienbar.
  if ('reason' in result) rejected('approve', result.reason)
  else sent.value = false
}
function rejected(decision: string, reason: NativeReason) {
  failure.value = reason
  // Nur eine vor dem Versand verweigerte Freigabe lässt eine weitere Entscheidung zu.
  const approving = decision === 'approve' || decision === 'approve-session'
  if (approving && (reason === 'missing-folder' || reason === 'folder-busy')) sent.value = false
}
</script>

<template>
  <section
    v-if="request"
    :key="binding"
    ref="card"
    tabindex="-1"
    class="native-decision"
    :aria-label="t.nativeDecision[request.kind]"
  >
    <strong>{{ t.nativeDecision[request.kind] }}</strong>
    <div v-if="!prose" class="folder">{{ folder }}</div>
    <div>{{ details }}</div>
    <code v-if="toolCall" class="tool-name">{{ toolCall.name }}</code>
    <pre :class="{ task: prose }" tabindex="0">{{ subject }}</pre>
    <template v-if="request.change">
      <strong>{{ t.nativeOptions.change[request.change.operation] }}</strong>
      <pre class="preview" tabindex="0">{{ request.change.preview }}</pre>
    </template>
    <span :id="warningId" v-show="!question">{{ warning }}</span>
    <NativeQuestionInput v-if="question" v-model="text" :choices="request.choices" :locked="locked" />
    <div class="actions" @keydown.enter.space.capture="ignoreRepeat">
      <span role="status">{{ status }}</span>
      <button class="button" type="button" :disabled="locked" @click="decide('deny')">
        {{ t.nativeDecision.deny }}
      </button>
      <div v-if="primary" class="split-button">
        <button
          type="button"
          class="button primary"
          :class="{ main: wider.length }"
          :aria-describedby="command ? warningId : undefined"
          :disabled="primary.disabled"
          @click="decide(primary.decision)"
        >
          {{ consent }}
        </button>
        <MenuArrow
          v-if="wider.length"
          :items="wider"
          :label="t.nativeDecision.more"
          :disabled="locked"
          :aria-describedby="warningId"
        />
      </div>
    </div>
  </section>
</template>

<style scoped>
.native-decision {
  display: grid;
  margin-bottom: 8px;
  min-width: 0;
  overflow-wrap: anywhere;
  grid-template-columns: minmax(0, 1fr);
  gap: 8px;
  padding: 12px;
  background: var(--amber-bg);
  border: 1px solid var(--amber-line);
  border-radius: var(--radius-m);
}
.folder,
.tool-name,
pre {
  font: var(--text-m)/1.5 var(--mono);
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  user-select: text;
}
.folder {
  color: var(--muted);
}
.tool-name {
  font-weight: 600;
}
pre {
  margin: 0;
  max-height: 12em;
  overflow: auto;
}
pre.task {
  font: inherit;
}
.actions {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 6px 8px;
  flex-wrap: wrap;
}
.actions span {
  margin-right: auto;
}
</style>
