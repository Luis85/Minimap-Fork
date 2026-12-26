<script setup lang="ts">
/** Getrennte Unterhaltungen. Der simulierte Agent arbeitet nur mit den zwei Feedback-Eingaben. */
import { computed, nextTick, ref, watch } from 'vue'
import {
  ArrowUp,
  Check,
  ChevronRight,
  CircleCheck,
  Globe,
  LockKeyhole,
  MessageSquarePlus,
  PencilLine,
  SquarePen
} from '@lucide/vue'
import { useClickdummy } from '@clickdummy/kit'
import ScreenHeader from '@src/renderer/src/phone/components/frame/ScreenHeader.vue'
import ScreenNotice from '@src/renderer/src/phone/components/frame/ScreenNotice.vue'
import '@src/renderer/src/phone/phone.css'

const { state, isOn, load } = useClickdummy()
const example = 'Wenn ich im Gedankenbaum zur Karte wechsle, verliere ich den ausgewählten Zettel.'
const detail = 'Die Karte soll sich direkt auf den ausgewählten Zettel zentrieren.'
const first = ref(example)
const reply = ref(detail)
const draft = ref('')
const followup = ref('')
const projectText = ref('')
const projectMessages = ref<string[]>([])
const auth = isOn('auth')
const uncertain = ref(false)
const reviewing = ref(false)
const resume = ref('chat')
const content = ref<HTMLElement>()
const subject = ref('Gedankenbaum · Auswahl beim Wechsel zur Karte behalten')
const body = ref([example, detail].join('\n\n'))
const kind = ref<'problem' | 'idea' | 'other'>(state.value === 'start' || state.value === 'chat' ? 'other' : 'problem')
const prompts = {
  problem: 'Was hätte stattdessen passieren sollen?',
  idea: 'In welcher Situation würde dir das helfen?',
  other: 'Was ist dir dabei besonders wichtig?'
}
const examples = [
  { id: 'problem', label: 'Problem melden', text: example },
  { id: 'idea', label: 'Idee vorschlagen', text: 'Ich würde meine wichtigsten Zettel gerne anheften.' },
  { id: 'other', label: 'Rückmeldung geben', text: 'Die nummerierten Schritte helfen mir beim Wiedereinstieg.' }
] as const
const inProject = computed(() => state.value === 'start')
const inPreview = computed(() => state.value === 'vorschau')
const complete = computed(() => state.value === 'fertig')
const conversation = computed(() => state.value === 'frage')
const busy = ref(false)
const text = computed({
  get: () => (inProject.value ? projectText.value : conversation.value ? followup.value : draft.value),
  set: (value: string) => {
    if (inProject.value) projectText.value = value
    else if (conversation.value) followup.value = value
    else draft.value = value
  }
})
const valid = computed(() => subject.value.trim() && body.value.trim())
function switchTo(next: string) {
  state.value = next
  nextTick(() => content.value?.scrollTo(0, 0))
}
function back() {
  if (inPreview.value && !uncertain.value) {
    switchTo('frage')
    return
  }
  resume.value = complete.value ? 'chat' : state.value
  if (complete.value) reset()
  switchTo('start')
}
function reset() {
  reviewing.value = false
  draft.value = ''
  followup.value = ''
  reply.value = ''
  kind.value = 'other'
}
function send() {
  if (!text.value.trim()) return
  if (inProject.value) {
    projectMessages.value.push(text.value.trim())
    projectText.value = ''
    nextTick(() => {
      if (content.value) content.value.scrollTop = content.value.scrollHeight
    })
  } else if (!conversation.value) {
    first.value = draft.value.trim()
    reply.value = ''
    switchTo('frage')
  } else review()
}
function review() {
  if (!reviewing.value || followup.value.trim() !== reply.value) {
    reply.value = followup.value.trim()
    if (first.value !== example) subject.value = first.value.split('\n')[0]!.slice(0, 95)
    else subject.value = 'Gedankenbaum · Auswahl beim Wechsel zur Karte behalten'
    body.value = [first.value, reply.value].filter(Boolean).join('\n\n')
  }
  reviewing.value = true
  switchTo('vorschau')
}
function publish() {
  if (!valid.value || auth || busy.value || uncertain.value) return
  busy.value = true
  if (isOn('offline')) uncertain.value = true
  else switchTo('fertig')
  busy.value = false
}
function copyDraft() {
  copyStatus.value = ''
  navigator.clipboard?.writeText(subject.value + '\n\n' + body.value).then(
    () => (copyStatus.value = 'Entwurf kopiert'),
    () => (copyStatus.value = 'Bitte Text im Entwurf markieren und kopieren.')
  )
  if (!navigator.clipboard) copyStatus.value = 'Bitte Text im Entwurf markieren und kopieren.'
}
const copyStatus = ref('')
if (state.value !== 'start' && state.value !== 'chat') {
  followup.value = detail
  if (load) body.value = Array.from({ length: 12 }, (_, i) => 'Schritt ' + (i + 1) + ' · ' + example).join('\n\n')
}
watch(state, () => (copyStatus.value = ''))
</script>

<template>
  <div class="stage">
    <main class="remote">
      <ScreenHeader v-if="inProject" title="Gedankenbaum" root>
        Remote Control
        <template #end>
          <UButton class="feedback" @click="switchTo(resume)"><MessageSquarePlus />Feedback</UButton>
        </template>
      </ScreenHeader>
      <ScreenHeader
        v-else
        :key="state"
        :title="inPreview ? 'Issue prüfen' : complete ? 'Feedback gesendet' : 'User Feedback'"
        @back="back"
      >
        <template v-if="complete"><Globe />Öffentlich auf GitHub</template>
        <template v-else-if="uncertain">Status unklar</template
        ><template v-else><LockKeyhole />Noch nicht veröffentlicht</template>
      </ScreenHeader>
      <ScreenNotice v-if="inPreview && auth" text="GitHub ist nicht verbunden. Dein Entwurf bleibt hier." />
      <ScreenNotice
        v-if="inPreview && uncertain"
        text="Die Bestätigung fehlt. Prüfe zuerst, ob das Issue schon angelegt wurde."
      />
      <div ref="content" class="content">
        <template v-if="inProject">
          <p class="mine">Wie finde ich vom Watcher zurück zum ersten Chat?</p>
          <div class="speaker">Minimap</div>
          <p>
            Tippe oben auf „Pfad“. Ganz oben steht der erste Chat. Darunter siehst du die einzelnen Gedanken bis zum
            Watcher.
          </p>
          <p v-for="(line, i) in projectMessages" :key="i" class="mine">{{ line }}</p>
        </template>
        <template v-else-if="inPreview">
          <div class="destination">
            <Globe />
            <div>MichaelKayos/Minimap<small>Öffentlich · für alle sichtbar</small></div>
          </div>
          <label
            >Titel<UTextarea
              v-model="subject"
              aria-label="Titel"
              :rows="2"
              autoresize
              class="field"
              placeholder="Titel des Issues"
              :disabled="uncertain"
          /></label>
          <label
            >Beschreibung<UTextarea
              v-model="body"
              aria-label="Beschreibung"
              class="field"
              :rows="7"
              autoresize
              :disabled="uncertain"
          /></label>
          <p class="fine">Nur Titel und Beschreibung werden veröffentlicht. Prüfe beides auf private Angaben.</p>
        </template>
        <template v-else-if="complete">
          <div class="success"><CircleCheck />Issue erstellt · Simulation</div>
          <h2>{{ subject }}</h2>
          <p class="fine">MichaelKayos/Minimap · #1234 (Beispiel)</p>
          <p class="summary">{{ body }}</p>
        </template>
        <template v-else>
          <div class="speaker">Feedback-Agent</div>
          <p>Was möchtest du dem Minimap-Team mitteilen?</p>
          <p class="fine">Dein Projektchat bleibt privat. Du entscheidest, was auf GitHub erscheint.</p>
          <template v-if="conversation">
            <p class="mine">{{ first }}</p>
            <div class="speaker">Feedback-Agent</div>
            <p>{{ prompts[kind] }}</p>
            <UButton class="line" @click="review"
              ><PencilLine />{{ reviewing ? 'Zurück zum Entwurf' : 'Direkt zum Entwurf' }}<ChevronRight
            /></UButton>
          </template>
          <div v-else class="options">
            <UButton
              v-for="option in examples"
              :key="option.id"
              class="line"
              @click="
                kind = option.id;
                if (!draft.trim() || examples.some((e) => e.text === draft)) draft = option.text
              "
            >
              {{ option.label }}<ChevronRight />
            </UButton>
          </div>
        </template>
      </div>
      <footer v-if="inPreview">
        <p v-if="copyStatus" role="status">{{ copyStatus }}</p>
        <UButton v-if="auth" class="button primary" @click="copyDraft">Entwurf kopieren</UButton>
        <UButton
          v-else-if="uncertain"
          class="button primary"
          @click="
            uncertain = false;
            switchTo('fertig')
          "
          >Status prüfen</UButton
        >
        <UButton v-else class="button primary" :disabled="!valid || busy" @click="publish"
          >Issue veröffentlichen</UButton
        >
        <UButton v-if="!uncertain" class="button quiet" @click="back">Zurück zum Chat</UButton>
      </footer>
      <footer v-else-if="complete">
        <UButton class="button primary" @click="back">Zurück zum Projekt</UButton>
        <UButton
          class="button quiet"
          @click="
            reset();
            switchTo('chat')
          "
          ><SquarePen />Weiteres Feedback</UButton
        >
      </footer>
      <footer v-else>
        <form @submit.prevent="send">
          <UTextarea
            v-model="text"
            class="entry"
            :rows="2"
            :aria-label="inProject ? 'Nachricht' : 'Feedback'"
            :placeholder="inProject ? 'Nachricht schreiben' : conversation ? 'Antwort ergänzen' : 'Feedback schreiben'"
          />
          <UButton
            type="submit"
            class="button primary send"
            :aria-label="conversation ? 'Entwurf erstellen' : 'Senden'"
            :disabled="!text.trim()"
          >
            <Check v-if="conversation" /><ArrowUp v-else />
          </UButton>
        </form>
        <span v-if="conversation" class="next">Nächster Schritt · Entwurf prüfen</span>
      </footer>
    </main>
  </div>
</template>

<style scoped>
.stage {
  height: 100dvh;
  display: grid;
  place-items: center;
  background: var(--sidebar);
  color: var(--text);
  padding: 16px;
  box-sizing: border-box;
}
.remote {
  width: min(100%, 410px);
  min-width: 0;
  height: min(810px, calc(100dvh - 32px));
  background: var(--base);
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border: 1px solid var(--line-strong);
  border-radius: var(--radius-xl);
  font-size: var(--text-reader);
  box-sizing: border-box;
}
.remote :deep(.top) {
  padding-block: 12px;
  border-bottom: 1px solid var(--line);
}
.remote :deep(.line svg) {
  width: 16px;
  height: 16px;
}
.remote :deep(button) {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  cursor: pointer;
  font: inherit;
  min-height: 44px;
}
.remote :deep(button:disabled) {
  opacity: 0.5;
  cursor: default;
}
.remote :deep(button:focus-visible) {
  outline: 2px solid var(--accent);
  outline-offset: -3px;
}
svg {
  width: 18px;
  height: 18px;
  flex: none;
}
.feedback {
  color: var(--accent);
  padding: 0 12px;
  font-size: var(--text-base);
}
.content {
  overflow: auto;
  flex: 1;
  min-height: 0;
  padding: 20px;
  overscroll-behavior: contain;
}
p,
h2 {
  margin: 0;
  line-height: 1.55;
  overflow-wrap: anywhere;
  white-space: pre-wrap;
}
h2 {
  font-size: var(--text-page);
}
.fine,
small,
.next {
  font-size: var(--text-base);
  line-height: 1.45;
  color: var(--muted);
}
.fine {
  margin-top: 12px;
}
.mine {
  margin: 10px 0 24px auto;
  max-width: 84%;
  width: fit-content;
  background: var(--selected);
  padding: 12px 15px;
  border-radius: var(--radius-l);
}
.speaker {
  font-size: var(--text-m);
  font-weight: 600;
  color: var(--accent);
  margin-bottom: 5px;
}
.options {
  margin-top: 24px;
}
.remote :deep(button.line) {
  width: 100%;
  text-align: left;
  background: none;
  border: 0;
  border-bottom: 1px solid var(--line);
  color: var(--accent);
  justify-content: flex-start;
  padding: 12px 0;
  min-height: 50px;
}
.line :deep(svg:last-child) {
  margin-left: auto;
}
.destination,
.success {
  display: flex;
  align-items: center;
  gap: 12px;
  font-weight: 600;
}
.destination {
  padding-bottom: 18px;
  border-bottom: 1px solid var(--line);
}
.destination small {
  display: block;
  font-weight: 400;
  margin-top: 3px;
}
.success {
  color: var(--accent);
  margin-bottom: 18px;
}
.summary {
  margin-top: 22px;
}
label {
  display: grid;
  gap: 8px;
  margin-top: 20px;
  font-size: var(--text-base);
  font-weight: 600;
}
.field,
.entry {
  min-width: 0;
  display: block;
}
.remote :deep(input),
.remote :deep(textarea) {
  display: block;
  font: inherit;
  font-weight: 400;
  font-size: var(--text-l);
  color: var(--text);
  line-height: 1.45;
  width: 100%;
  padding: 11px 12px;
  box-sizing: border-box;
  resize: vertical;
  background: var(--surface);
  border: 1px solid var(--field-line);
  border-radius: var(--radius-l);
}
.remote :deep(input:focus),
.remote :deep(textarea:focus) {
  outline: 2px solid var(--accent);
  outline-offset: 1px;
}
footer {
  padding: 10px 16px 16px;
  display: grid;
  gap: 7px;
}
form {
  display: flex;
  align-items: end;
  gap: 10px;
  padding: 7px;
  border-radius: var(--radius-xl);
  border: 1px solid var(--field-line);
  background: var(--surface);
}
form:focus-within {
  border-color: var(--accent);
}
.entry {
  flex: 1;
}
.remote :deep(.entry textarea) {
  resize: none;
  background: none;
  border: 0;
  outline: none;
  padding: 7px;
}
.send {
  width: 44px;
  height: 44px;
  flex: none;
  padding: 0;
}
.next {
  text-align: center;
  font-size: var(--text-m);
}
@media (max-width: 540px) {
  .stage {
    padding: 0;
  }
  .remote {
    width: 100%;
    height: 100dvh;
    border: 0;
    border-radius: 0;
  }
  footer {
    padding-bottom: max(58px, env(safe-area-inset-bottom));
  }
}
</style>
