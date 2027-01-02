<script setup lang="ts">
/**
 * Entwurf (sessions/131, 132; Fork-PR 62): Ein neuer Chat ist zuerst nur ein Entwurf. Er steht in der Liste, übersteht
 * einen Neustart und wird mit dem ersten Senden an derselben Stelle zum Chat. Jeder Entwurf sendet für sich: Wer
 * währenddessen wechselt, schreibt ungestört weiter.
 */
import { computed, nextTick, reactive, ref, useTemplateRef, watch } from 'vue'
import { useClickdummy } from '@clickdummy/kit'
import { currentLanguage } from '@src/renderer/src/composables/use-i18n'
import { entryPath, sessionIdFrom } from '@src/shared/brands'
import { remoteText } from '@src/shared/i18n/remote'
import { useNativeChatStore } from '@src/renderer/src/stores/native-chat'
import AppIcon from '@src/renderer/src/components/ui/AppIcon.vue'
import { sessionStatusWord } from '@src/renderer/src/sessions/status'
import NativeChatIdentity from '@src/renderer/src/components/sessions/NativeChatIdentity.vue'
import type { TreeRow } from '@src/renderer/src/sessions/session-tree'
import type { Session } from '@src/shared/session'
import { asSession, chats as sampleChats } from '../chat-status/daten'
import { shown, useDraftWords, type DraftStatus } from '../chat-status/woerter'
import '../chat-status/status.css'
import Composer from './Composer.vue'
import Liste from './Liste.vue'
import Nachricht from './Nachricht.vue'
import { eight, entry, isEmpty, lastChoice, providerOf, remember, store, stored, two, withTarget, type DraftEntry, type Reason } from './entwuerfe'
import { texts } from './texte'

type Carried = Pick<DraftEntry, 'from' | 'files' | 'ticket'>
interface Chat extends DraftEntry {
  state: DraftStatus
  ago: number
  old?: 'ended' | 'runs' | 'unknown' | undefined
  messages: { own: boolean; text: string; carried?: Carried | undefined }[]
}
type Step = 'folder' | 'agent'
const { state: scene, isOn } = useClickdummy()
const language = currentLanguage()
useDraftWords(language, false)
const w = texts[language]
const phone = remoteText(language)
const now = Date.now()
const fields = useNativeChatStore()
const identity = (id: string) => sessionIdFrom(id)!

const drafts = ref<DraftEntry[]>([])
const chats = ref<Chat[]>([])
const discarded = ref<DraftEntry[]>([])
const open = ref<string>()
/** Je Entwurf der laufende Schritt seines Versands, in den Worten der Handyseite. */
const sends = reactive(new Map<string, Step>())
const timers = new Map<string, number[]>()
/** Was im Entwurf scheitern soll, bis es behoben ist. */
let failing: Reason | undefined
const elsewhere = ref<string>()
const aside = computed(() => scene.value === 'seitenleiste')
const composer = useTemplateRef<InstanceType<typeof Composer>>('composer')
const list = useTemplateRef<InstanceType<typeof Liste>>('list')
const next = useTemplateRef<HTMLButtonElement>('next')

const draft = computed(() => drafts.value.find(({ id }) => id === open.value))
const chat = computed(() => chats.value.find(({ id }) => id === open.value))
const current = computed((): DraftEntry | undefined => draft.value ?? chat.value)
const step = computed(() => (open.value ? sends.get(open.value) : undefined))
const sendingIds = computed(() => new Set(sends.keys()))
const listed = computed(() => drafts.value.filter((one) => !isEmpty(one) || one.id === open.value))
const firstLine = ({ name, text, files, from }: DraftEntry): string =>
  name.trim() || text.trim().split('\n')[0] || from?.title || files[0] || w.newChat
const carriedBy = ({ from, files, ticket }: DraftEntry): Carried => ({ from, files: [...files], ticket })
const focus = () => void nextTick(() => composer.value?.focus())

const samples = (): Chat[] =>
  sampleChats()
    .slice(0, 8)
    .filter(({ id }) => id !== 'c2')
    .map((one) => ({
      ...entry({ id: one.id, name: one.title, target: one.provider === 'codex' ? 'codex' : 'claude:privat', text: one.title }),
      state: one.state,
      ago: one.ago,
      messages: [{ own: false, text: one.last }]
    }))

function setUp(name: string): void {
  for (const all of timers.values()) all.forEach(clearTimeout)
  sends.clear()
  discarded.value = []
  elsewhere.value = undefined
  failing = name === 'abgelehnt' ? (isOn('limit') ? 'limit' : isOn('platte') ? 'disk' : 'login') : undefined
  const saved = stored<Chat>(name)
  if (saved) {
    drafts.value = saved.drafts
    chats.value = saved.chats
    open.value = [...saved.drafts, ...saved.chats].some(({ id }) => id === saved.open) ? saved.open : undefined
    return focus()
  }
  chats.value = samples()
  const fresh = isOn('viele') ? eight() : ['leer', 'seitenleiste', 'terminal'].includes(name) ? [] : two()
  if (name === 'leer' || name === 'seitenleiste') fresh.unshift(entry())
  if (name === 'terminal') fresh.unshift(entry({ kind: 'terminal' }))
  if (name === 'fortsetzen') fresh.unshift(entry({ from: { title: 'Sitzungsdauer klären', parts: ['ask', 'latest'] } }))
  if (name === 'abgelehnt') fresh[0]!.refused = failing
  if (name === 'verfallen') fresh[0]!.lapsed = { was: 'Claude · Arbeit', now: 'Claude · Privat' }
  if (name === 'zwei-fenster') fresh[0]!.elsewhere = true
  if (name === 'senden') fresh[0]!.folder = 'worktree'
  drafts.value = fresh
  open.value = ['entwuerfe', 'zwei-fenster'].includes(name) ? undefined : fresh[0]?.id
  if (name.startsWith('unklar')) {
    const one = entry({ text: 'Baue den Link zum Zurücksetzen in die E-Mail ein.', target: 'codex' })
    const old = name === 'unklar-beendet' ? 'ended' : name === 'unklar-laeuft' ? 'runs' : 'unknown'
    chats.value.unshift({ ...one, state: 'unclear', ago: 0, old, messages: [{ own: true, text: one.text, carried: carriedBy(one) }] })
    open.value = one.id
  }
  focus()
  if (name === 'senden') void nextTick(() => send(fresh[0]!.id, 600_000))
}
watch(scene, setUp, { immediate: true })
watch([drafts, chats, open], () => store({ scene: scene.value, drafts: drafts.value, chats: chats.value, open: open.value }), { deep: true })

/** Ein leerer Entwurf bleibt nicht zurück. */
function leave(): void {
  const one = draft.value
  if (one && isEmpty(one) && !sends.has(one.id)) drafts.value = drafts.value.filter((other) => other !== one)
  elsewhere.value = undefined
  open.value = undefined
}
function close(): void {
  const id = open.value
  leave()
  list.value?.focus(id)
}
function show(id: string): void {
  if (id === open.value) return focus()
  // Ein Entwurf gehört einem Fenster: Das holt die App nach vorn, statt ihn zweimal zu öffnen.
  if (drafts.value.find((one) => one.id === id)?.elsewhere) return void (elsewhere.value = id)
  leave()
  open.value = id
  const one = chat.value
  if (one?.state === 'free') window.setTimeout(() => open.value === id && (one.state = 'waiting'), 900)
  focus()
}
/** Ist schon ein leerer Entwurf offen, geht der Fokus dorthin. */
function create(): void {
  if (draft.value && isEmpty(draft.value)) return focus()
  leave()
  const fresh = entry(lastChoice())
  drafts.value = [fresh, ...drafts.value]
  open.value = fresh.id
  focus()
}
const change = (part: Partial<DraftEntry>): void => void (draft.value && Object.assign(draft.value, part))
function discard(id: string): void {
  const one = drafts.value.find((other) => other.id === id)
  if (!one || sends.has(id)) return
  drafts.value = drafts.value.filter((other) => other !== one)
  if (open.value === id) open.value = undefined
  if (isEmpty(one)) return list.value?.focus(undefined)
  discarded.value = [one, ...discarded.value]
  list.value?.focus(id, 'undo')
}
function restore(id: string): void {
  const one = discarded.value.find((other) => other.id === id)
  if (!one) return
  leave()
  discarded.value = discarded.value.filter((other) => other !== one)
  drafts.value = [one, ...drafts.value]
  open.value = id
  focus()
}

/** Die Nachricht steht gleich im Verlauf, wie am Handy; erst bestätigt wird der Entwurf zum Chat. */
function send(id: string, ms = 900): void {
  const one = drafts.value.find((other) => other.id === id)
  if (!one || sends.has(id)) return
  one.refused = undefined
  one.kept = undefined
  const field = fields.draftFor(identity(id))
  sends.set(id, one.folder === 'worktree' ? 'folder' : 'agent')
  field.text = ''
  field.references = []
  const wait = one.folder === 'worktree'
  const later = (after: number, run: () => void) => timers.set(id, [...(timers.get(id) ?? []), window.setTimeout(run, after)])
  if (wait) later(ms * 2, () => sends.set(id, 'agent'))
  later(wait ? ms * 3 : ms, () => (failing ? putBack(one, { refused: failing }) : settle(one)))
  if (open.value === id) focus()
}
function settle(one: DraftEntry): void {
  sends.delete(one.id)
  timers.delete(one.id)
  remember(one)
  drafts.value = drafts.value.filter((other) => other.id !== one.id)
  const begun = one.text.trim() || one.files.length || one.from
  chats.value = [{ ...one, state: 'running', ago: 0, messages: begun ? [{ own: true, text: one.text, carried: carriedBy(one) }] : [] }, ...chats.value]
  answer(one.id)
}
/** Abgelehnt oder abgebrochen: Text, Dateien und Wahl stehen wieder im Feld, ein Nachtrag darunter. */
function putBack(one: DraftEntry, part: Partial<DraftEntry>): void {
  const field = fields.draftFor(identity(one.id))
  one.text = [one.text, field.text].filter((text) => text.trim()).join('\n\n')
  Object.assign(one, part)
  field.text = one.text
  field.references = one.files.map((path) => ({ kind: 'file' as const, entry: entryPath(path) }))
  sends.delete(one.id)
  if (open.value === one.id) focus()
}
function cancel(): void {
  const one = draft.value
  if (!one) return
  const made = one.folder === 'worktree' && step.value === 'agent'
  timers.get(one.id)?.forEach(clearTimeout)
  timers.delete(one.id)
  putBack(one, { kept: made ? 'minimap/csv-export' : undefined })
}
/** Behebt den Grund. Gesendet wird nur, wenn der Knopf es sagt. */
function fix(): void {
  const one = draft.value
  const reason = one?.refused
  if (!one || !reason) return
  failing = undefined
  one.refused = undefined
  if (reason === 'limit') change(withTarget(one, 'codex'))
  if (reason === 'disk') send(one.id)
  else focus()
}

function answer(id: string): void {
  window.setTimeout(() => {
    const one = chats.value.find((other) => other.id === id)
    if (!one || one.state !== 'running') return
    one.state = open.value === id ? 'waiting' : 'free'
    one.messages.push({ own: false, text: language === 'de' ? 'Ich habe angefangen und melde mich mit einem Plan.' : 'I have started and will come back with a plan.' })
  }, 3500)
}
/** Im begonnenen Chat: die nächste Nachricht, im Verlauf sofort zu sehen. */
function follow(): void {
  const one = chat.value
  const field = one && fields.draftFor(identity(one.id))
  if (!one || !field) return
  const files = field.references.flatMap((ref) => (ref.kind === 'file' ? [String(ref.entry)] : []))
  one.messages.push({ own: true, text: field.text, carried: { files, from: undefined, ticket: '' } })
  one.state = 'running'
  field.text = ''
  field.references = []
  answer(one.id)
}
function endOld(): void {
  if (chat.value) chat.value.old = 'ended'
  void nextTick(() => next.value?.focus())
}
function resolve(again: boolean): void {
  const one = chat.value
  if (!one) return
  Object.assign(one, { state: again ? 'running' : 'waiting', old: undefined })
  if (again) answer(one.id)
  focus()
}

const rows = computed(() =>
  chats.value.map((one): TreeRow<Session> => ({
    node: {
      kind: 'session',
      key: one.id,
      session: {
        ...asSession({ id: one.id, title: firstLine(one), feature: '', state: one.state, ago: one.ago, last: '', provider: providerOf(one) }, now),
        kind: undefined
      },
      title: firstLine(one),
      children: []
    },
    depth: 0,
    position: 1,
    siblings: 1
  }))
)
const oldWord = computed(() => ({ ended: w.ended, runs: w.stillRuns, unknown: w.unknown })[chat.value?.old ?? 'ended'])
const terminal = computed(() => chat.value?.kind === 'terminal')
/** Die eine Stelle, die Vorlesern den Stand nennt; Knöpfe stehen nie darin. */
const spoken = computed(() => {
  if (elsewhere.value) return w.otherWindow
  if (step.value) return `${w.sending} ${phone.startSteps.steps[step.value]}`
  if (draft.value?.refused) return `${w.notSent}: ${w.reasons[draft.value.refused]}`
  if (draft.value?.lapsed) return phone.startLapse.part(draft.value.lapsed.was, draft.value.lapsed.now)
  if (chat.value?.state === 'unclear') return `${w.unclear}. ${oldWord.value}`
  return ''
})
</script>

<template>
  <div class="fenster" :class="{ aside, offen: current }">
    <Liste
      ref="list"
      :words="w"
      :drafts="listed"
      :discarded="discarded"
      :rows="rows"
      :open="open"
      :sending="sendingIds"
      :title-of="firstLine"
      :elsewhere="elsewhere"
      @create="create"
      @show="show"
      @discard="discard"
      @restore="restore"
    />
    <main v-if="aside" class="haupt"><h1 class="page-title">README.md</h1><p>Beispielprojekt Nordlicht.</p></main>
    <component :is="aside ? 'section' : 'main'" v-if="current" class="chat" :aria-label="firstLine(current)">
      <header>
        <button type="button" class="icon-button zurueck" :aria-label="w.back" :title="w.back" @click="close"><AppIcon name="back" /></button>
        <div v-if="chat && terminal" class="terminal-kopf">
          <h1 class="truncate"><AppIcon name="terminal" class="small" /> {{ firstLine(chat) }}</h1>
          <span class="status-label" :class="`status-${chat.state}`"><span class="status-dot" aria-hidden="true"></span><span class="status-word">{{ sessionStatusWord(shown(chat.state)) }}</span></span>
          <span class="leise">{{ providerOf(chat) === 'claude' ? 'Claude Code' : 'Codex' }} · {{ w.terminal }}</span>
        </div>
        <NativeChatIdentity v-else-if="chat" :session-id="identity(chat.id)" :title="firstLine(chat)" :status="shown(chat.state)" :provider-id="providerOf(chat)" />
        <template v-else>
          <h1 class="name" :aria-label="firstLine(current)">
            <AppIcon name="rename" class="small" />
            <input :value="current.name" :placeholder="firstLine({ ...current, name: '' })" :aria-label="w.name" :title="firstLine(current)" :readonly="!!step" maxlength="120" @input="change({ name: ($event.target as HTMLInputElement).value })" @keydown.enter.prevent="focus" />
          </h1>
          <span class="leise">{{ step ? w.sending : w.draft }}</span>
        </template>
        <span class="aktionen">
          <button v-if="draft && !isEmpty(draft) && !step" type="button" class="button quiet" @click="discard(draft.id)">{{ w.discard }}</button>
          <button type="button" class="icon-button schliessen" :aria-label="w.close" :title="w.close" @click="close"><AppIcon name="close" /></button>
        </span>
      </header>
      <div v-if="terminal" class="konsole">&gt; claude<template v-for="(one, index) in chat!.messages" :key="index"><br />{{ one.own ? '> ' : '' }}{{ one.text }}</template></div>
      <div v-else class="verlauf">
        <template v-if="draft && step">
          <Nachricht :text="draft.text" :carried="draft" :words="w" />
          <p class="schritt">
            <span class="spinner small" aria-hidden="true"></span> {{ phone.startSteps.steps[step] }}
            <button type="button" class="button quiet" @click="cancel">{{ w.cancel }}</button>
          </p>
        </template>
        <template v-for="(one, index) in chat?.messages" :key="index">
          <Nachricht v-if="one.own" :text="one.text" :carried="one.carried" :words="w" />
          <p v-else class="antwort">{{ one.text }}</p>
        </template>
        <div v-if="chat?.state === 'unclear'" class="unklar">
          <p><strong>{{ w.unclear }}</strong> · {{ oldWord }}</p>
          <div class="knoepfe">
            <button v-if="chat.old === 'runs'" type="button" class="button" @click="endOld">{{ w.stop }}</button>
            <template v-else>
              <button type="button" class="button quiet" @click="resolve(false)">{{ w.leave }}</button>
              <button ref="next" type="button" class="button" aria-describedby="doppelt" @click="resolve(true)">{{ chat.old === 'ended' ? w.again : w.anyway }}</button>
            </template>
          </div>
          <p v-if="chat.old !== 'runs'" id="doppelt" class="leise">{{ w.twice }}</p>
        </div>
      </div>
      <div v-if="!terminal" class="unten">
        <Composer
          ref="composer"
          :key="current.id"
          :entry="current"
          :words="w"
          :started="!!chat"
          :sending="!!step"
          :blocked="chat?.state === 'unclear'"
          @send="chat ? follow() : send(current.id)"
          @empty="send(current.id)"
          @change="change"
        >
          <template #notice>
            <div v-if="draft?.refused" class="hinweis">
              <span><strong>{{ w.notSent }}</strong> · {{ w.reasons[draft.refused] }}</span>
              <button type="button" class="button" @click="fix">{{ w.fix[draft.refused] }}</button>
            </div>
            <div v-else-if="draft?.lapsed" class="hinweis">
              <span>{{ phone.startLapse.part(draft.lapsed.was, draft.lapsed.now) }}</span>
              <button type="button" class="button" @click="(change({ lapsed: undefined }), focus())">{{ phone.startLapse.accept }}</button>
            </div>
            <div v-else-if="draft?.kept" class="hinweis">
              <span>{{ phone.worktreeKept(draft.kept) }}</span>
            </div>
          </template>
        </Composer>
      </div>
    </component>
    <main v-else-if="!aside" class="leer">
      <button type="button" class="button primary" @click="create"><AppIcon name="plus" /> {{ w.newChat }}</button>
    </main>
    <p class="visually-hidden" role="status">{{ spoken }}</p>
  </div>
</template>

<style scoped>
.fenster {
  position: relative;
  display: grid;
  grid-template-columns: 252px minmax(0, 1fr);
  grid-template-rows: minmax(0, 1fr);
  height: 100vh;
  background: var(--base);
}
.fenster.aside {
  grid-template-columns: 252px minmax(0, 1fr) 380px;
}
.leise {
  flex: none;
  color: var(--muted);
  font-size: var(--text-s);
}
.haupt {
  padding: 28px 34px;
  overflow: auto;
}
.aside .chat {
  grid-column: 3;
  border-left: 1px solid var(--line);
}
.chat {
  display: grid;
  grid-template-rows: 44px minmax(0, 1fr) auto;
  grid-template-columns: minmax(0, 1fr);
  min-width: 0;
  container-type: inline-size;
}
header {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  padding: 0 8px 0 14px;
  border-bottom: 1px solid var(--line);
}
header h1 {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  margin: 0;
  font-size: var(--text-base);
}
.name {
  flex: 0 1 auto;
  max-width: 46ch;
}
.name input {
  field-sizing: content;
  min-width: 60px;
  max-width: 100%;
  height: 28px;
  min-height: 0;
  padding: 0 6px;
  overflow: hidden;
  color: inherit;
  font: inherit;
  font-weight: 670;
  text-overflow: ellipsis;
  background: transparent;
  border-color: transparent;
}
.name input:hover:not(:read-only),
.name input:focus {
  border-color: var(--field-line);
}
.name input::placeholder {
  color: var(--text);
  opacity: 1;
}
.terminal-kopf {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}
.aktionen {
  display: flex;
  flex: none;
  align-items: center;
  gap: 4px;
  margin-inline-start: auto;
}
.aktionen .button {
  height: 28px;
  min-height: 0;
  padding-block: 0;
  font-size: var(--text-s);
}
.zurueck {
  display: none;
}
.verlauf,
.unten {
  box-sizing: border-box;
  width: 100%;
  max-width: 760px;
  margin-inline: auto;
  padding: 16px 20px;
}
.verlauf {
  overflow: auto;
}
.unten {
  padding-top: 4px;
}
.antwort {
  margin: 8px 0 14px;
  overflow-wrap: anywhere;
}
.konsole {
  grid-row: 2 / 4;
  padding: 14px 16px;
  overflow: auto;
  background: var(--inset);
  font-family: var(--mono);
  font-size: var(--text-s);
  line-height: 1.6;
}
.schritt {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
  margin: 0;
  color: var(--muted);
  font-size: var(--text-s);
}
.schritt .button {
  height: 28px;
  min-height: 0;
  padding-block: 0;
  font-size: var(--text-s);
}
.unklar {
  display: grid;
  justify-items: end;
  gap: 6px;
  font-size: var(--text-s);
  text-align: right;
}
.unklar p {
  margin: 0;
}
.unklar strong {
  color: var(--amber);
}
.knoepfe {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 6px;
}
.hinweis {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 6px 12px;
  min-height: 34px;
  padding: 6px 8px 6px 14px;
  border: 1px solid var(--line-strong);
  border-radius: var(--radius-l);
  background: var(--surface);
  font-size: var(--text-m);
}
.hinweis > span {
  flex: 1 1 200px;
}
.leer {
  display: grid;
  place-items: center;
}
/* Schmal ist entweder die Liste oder der Chat zu sehen; der Pfeil führt zurück. */
@media (max-width: 760px) {
  .fenster,
  .fenster.aside {
    grid-template-columns: minmax(0, 1fr);
  }
  .aside .chat {
    grid-column: 1;
    border-left: 0;
  }
  .fenster.offen > .leiste,
  .leer,
  .haupt,
  .schliessen {
    display: none;
  }
  .zurueck {
    display: inline-flex;
  }
  header {
    padding-left: 8px;
  }
}
</style>
