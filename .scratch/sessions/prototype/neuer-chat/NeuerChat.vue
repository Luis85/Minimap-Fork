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
import { briefText, filledFields, newBrief, nextBrief, withKind } from './auftrag'
import Composer from './Composer.vue'
import Liste from './Liste.vue'
import { useRun, type Own, type Running } from './lauf'
import { insideOf, nothing } from './mitgegeben'
import { useParts } from './teile'
import Vorschau from './Vorschau.vue'
import Verlauf, { type Carried } from './Verlauf.vue'
import { UMFELDER, type UmfeldId } from './einsatz'
import { firstPrototype, openDecision } from './beispiele'
import { eight, entry, isEmpty, lastChoice, providerOf, remember, shares, store, stored, two, withTarget, type DraftEntry, type Reason } from './entwuerfe'
import { texts } from './texte'

interface Chat extends DraftEntry, Running {
  state: DraftStatus
  ago: number
  old?: 'ended' | 'runs' | 'unknown' | undefined
  /** Gelöste Verknüpfungen. */
  released: string[]
  changes: string[]
  branches: { id: string; name: string }[]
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
const phoneSized = computed(() => scene.value.startsWith('handy'))
/** Was der Nutzer vor sich hat, wenn er beginnt; daraus kommen Vorschläge, Ticket und „Was ich gerade sehe“. */
const around = computed((): UmfeldId => ({ ticket: 'ticket', 'handy-menue': 'ticket', seitenleiste: 'datei', aenderungen: 'aenderungen' } as Record<string, UmfeldId>)[scene.value] ?? 'projekt')
function begin(part: Partial<DraftEntry> = {}): DraftEntry {
  const spot = UMFELDER[around.value]
  return entry({ around: around.value, ticket: 'ticket' in spot ? spot.ticket : '', brief: newBrief({ seen: 'seen' in spot && shares() ? spot.seen : undefined }), ...part })
}
const begins = ['leer', 'seitenleiste', 'ticket', 'aenderungen', 'menue', 'handy', 'handy-menue', 'auftrag', 'suche']
const composer = useTemplateRef<InstanceType<typeof Composer>>('composer')
const list = useTemplateRef<InstanceType<typeof Liste>>('list')
const next = useTemplateRef<HTMLButtonElement>('next')

const draft = computed(() => drafts.value.find(({ id }) => id === open.value))
const chat = computed(() => chats.value.find(({ id }) => id === open.value))
const current = computed((): DraftEntry | undefined => draft.value ?? chat.value)
const step = computed(() => (open.value ? sends.get(open.value) : undefined))
const sendingIds = computed(() => new Set(sends.keys()))
const listed = computed(() => drafts.value.filter((one) => !isEmpty(one) || one.id === open.value))
const firstLine = ({ name, text, files, from, brief }: DraftEntry): string =>
  name.trim() || text.trim().split('\n')[0] || filledFields(brief)[0]?.[1] || from?.title || files[0] || w.newChat
/** Womit jeder Chat beginnt. */
const blank = () => ({ waits: [], released: [], changes: [], branches: [] })
const carriedBy = ({ from, files, ticket, brief }: DraftEntry): Carried => ({ from, files: [...files], ticket, items: [...brief.items], notes: [...brief.notes], extra: briefText(brief, w.brief) })
const focus = () => void nextTick(() => composer.value?.focus())

const samples = (): Chat[] =>
  sampleChats()
    .slice(0, 8)
    .filter(({ id }) => id !== 'c2')
    .map((one) => ({
      ...entry({ id: one.id, name: one.title, target: one.provider === 'codex' ? 'codex' : 'claude:privat', text: one.title }),
      state: one.state,
      ago: one.ago,
      ...blank(),
      filled: 11,
      messages: [{ kind: 'answer', text: one.last }]
    }))

const longChat = (running: boolean): Chat => ({
  ...entry({ id: 'lang', name: 'Anmeldung erneuern' }),
  state: running ? 'running' : 'waiting',
  ago: 0,
  ...blank(),
  changes: ['src/anmeldung/sitzung.ts', 'src/anmeldung/geraet.ts', 'src/anmeldung/sitzung.test.ts'],
  filled: 34,
  messages: [
    { kind: 'own', text: 'Die Anmeldung soll 30 Tage halten, aber nur auf eigenen Geräten.', carried: { from: undefined, files: ['src/anmeldung/sitzung.ts', 'src/anmeldung/geraet.ts'], ticket: '01', items: [`${w.find.one.pulls} #12 Anmeldung erneuern`], extra: 'Fertig, wenn: Die App fragt auf fremden Geräten jedes Mal.\nErgebnis: Fertige Änderung\nFrag nach, bevor du anfängst, wenn etwas unklar ist.' } },
    { kind: 'work', steps: [{ text: 'src/anmeldung/sitzung.ts', state: 'done' }, { text: 'src/anmeldung/geraet.ts', state: 'done' }, { text: 'npm test', state: 'failed' }] },
    { kind: 'answer', text: 'Die Dauer stand an drei Stellen, jetzt an einer. Ein Test scheitert noch: Er erwartet 12 Stunden auf allen Geräten.\n\nSoll ich den Test an die neue Regel anpassen?' },
    { kind: 'own', text: 'Ja, bitte.' },
    { kind: 'wake' },
    { kind: 'work', steps: [{ text: 'sitzung.test.ts', state: 'done' }, { text: 'npm test', state: running ? 'running' : 'done' }] },
    ...(running ? [] : [{ kind: 'answer' as const, text: 'Der Test prüft jetzt beide Fälle, und alle Tests laufen durch. Drei Dateien sind geändert.' }])
  ]
})
/** Was der Chat bisher bekam, für Zähler und Menü. */
const inside = computed(() => (chat.value ? insideOf(chat.value.messages, w, chat.value) : nothing))
const run = useRun<Chat>(w, (one) => one.state === 'running', (one, on) => (one.state = on ? 'running' : open.value === one.id ? 'waiting' : 'free'))
/** Die Antwort, ab der die nächste Nachricht einen eigenen Chat beginnt. */
const spot = ref<number>()
const spotText = computed(() => {
  const row = spot.value === undefined ? undefined : chat.value?.messages[spot.value]
  return row?.kind === 'answer' || row?.kind === 'own' ? row.text.split('\n')[0] : undefined
})
const parts = useParts({ chat, run, words: w, field: () => (chat.value ? fields.draftFor(identity(chat.value.id)) : undefined), focus })
/** Eine Rückmeldung aus dem Clickdummy steht gleich im Composer. */
function note(target: string, text: string): void {
  const row = parts.viewed.value
  const one = chat.value
  if (row && one) one.brief = { ...one.brief, notes: [...one.brief.notes, w.card.note(one.brief.notes.length + 1, row.title, row.version, target, text)] }
}
function reuse(text: string): void {
  const field = chat.value && fields.draftFor(identity(chat.value.id))
  if (field) field.text = [field.text.trim(), text].filter(Boolean).join('\n\n')
  focus()
}
watch(open, () => (spot.value = undefined))
const recipients = computed(() => chats.value.filter(({ kind, state }) => kind === 'chat' && state !== 'unclear').map((one) => ({ id: one.id, name: firstLine(one) })))
/** Erledigt es und sagt es dort, wo der Nutzer gerade liest. */
function compact(): void {
  const one = chat.value
  if (!one) return
  const to = Math.min(one.filled, 6)
  one.messages.push({ kind: 'wake', text: w.find.compacted(one.filled, to) })
  one.filled = to
  focus()
}
function quote(text: string): void {
  const field = chat.value && fields.draftFor(identity(chat.value.id))
  if (!field) return
  field.text = [field.text.trim(), text.replace(/^/gm, '> ') + '\n\n'].filter(Boolean).join('\n\n')
  focus()
}
function fork(): void {
  const title = chat.value && firstLine(chat.value)
  if (!title) return
  const fresh = entry({ ...lastChoice(), from: { title, parts: ['ask', 'latest'] } })
  drafts.value = [fresh, ...drafts.value]
  open.value = fresh.id
  focus()
}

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
  const fresh = isOn('viele') ? eight() : [...begins, 'terminal'].includes(name) ? [] : two()
  if (begins.includes(name)) fresh.unshift(begin())
  if (name === 'auftrag') Object.assign(fresh[0]!, { text: 'Der Download bricht ab.', brief: withKind(newBrief(), 'fix') })
  if (name === 'terminal') fresh.unshift(entry({ kind: 'terminal' }))
  if (name === 'fortsetzen') fresh.unshift(entry({ from: { title: 'Sitzungsdauer klären', parts: ['ask', 'latest'] } }))
  if (name === 'abgelehnt') fresh[0]!.refused = failing
  if (name === 'verfallen') fresh[0]!.lapsed = { was: 'Claude · Arbeit', now: 'Claude · Privat' }
  if (name === 'zwei-fenster') fresh[0]!.elsewhere = true
  if (name === 'senden') fresh[0]!.folder = 'worktree'
  drafts.value = fresh
  open.value = ['entwuerfe', 'zwei-fenster'].includes(name) ? undefined : fresh[0]?.id
  if (name.endsWith('verlauf') || name === 'laeuft' || name === 'freigabe' || name === 'verknuepft' || name === 'entscheidung' || name === 'clickdummy') {
    const one = longChat(name === 'laeuft')
    if (name === 'laeuft') one.waits = [{ kind: 'own', text: 'Danach bitte auch die Hilfe anpassen.' }]
    if (name === 'freigabe') Object.assign(one, { state: 'needs-you', asked: { text: 'Darf ich das ausführen?', what: 'npm install' } })
    if (name === 'entscheidung') {
      one.state = 'needs-you'
      one.messages.push(openDecision())
    }
    if (name === 'clickdummy') one.messages.push(firstPrototype())
    chats.value.unshift(one)
    open.value = 'lang'
  }
  if (name.startsWith('unklar')) {
    const one = entry({ text: 'Baue den Link zum Zurücksetzen in die E-Mail ein.', target: 'codex' })
    const old = name === 'unklar-beendet' ? 'ended' : name === 'unklar-laeuft' ? 'runs' : 'unknown'
    chats.value.unshift({ ...one, state: 'unclear', ago: 0, old, ...blank(), filled: 2, messages: [{ kind: 'own', text: one.text, carried: carriedBy(one) }] })
    open.value = one.id
  }
  focus()
  if (name === 'senden') void nextTick(() => send(fresh[0]!.id, 600_000))
}
watch(scene, setUp, { immediate: true })
watch([drafts, chats, open], () => store({ scene: scene.value, drafts: drafts.value, chats: chats.value, open: open.value }), { deep: true })

const scroller = useTemplateRef<HTMLElement>('scroller')
/** Ein offener Chat steht am Ende; Neues kommt dort dazu. */
let atEnd = true
const toEnd = () => scroller.value?.scrollTo({ top: scroller.value.scrollHeight })
watch([() => chat.value?.messages.length, open], () => void nextTick(toEnd))
// Wächst der Composer, bleibt das Ende stehen, wo man es liest.
const sizes = new ResizeObserver(() => atEnd && toEnd())
watch(scroller, (box) => {
  sizes.disconnect()
  if (!box) return
  atEnd = true
  toEnd()
  sizes.observe(box)
  box.addEventListener('scroll', () => (atEnd = box.scrollTop + box.clientHeight > box.scrollHeight - 24), { passive: true })
}, { flush: 'post' })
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
  const fresh = begin(lastChoice())
  drafts.value = [fresh, ...drafts.value]
  open.value = fresh.id
  focus()
}
const change = (part: Partial<DraftEntry>): void => void (current.value && Object.assign(current.value, part))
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
  const existing = one.to ? chats.value.find((other) => other.id === one.to) : undefined
  if (existing) {
    const row: Own = { kind: 'own', text: one.text, carried: carriedBy(one) }
    drafts.value = drafts.value.filter((other) => other !== one)
    open.value = existing.id
    return run.send(existing, row)
  }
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
  const begun = one.text.trim() || one.files.length || one.from || one.brief.items.length || filledFields(one.brief).length
  chats.value = [{ ...one, brief: nextBrief(one.brief), state: 'running', ago: 0, ...blank(), filled: 2, messages: begun ? [{ kind: 'own', text: one.text, carried: carriedBy(one) }] : [] }, ...chats.value]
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
  const one = chats.value.find((other) => other.id === id)
  if (one) run.begin(one)
}
/** Im begonnenen Chat: die nächste Nachricht, im Verlauf sofort zu sehen. */
function follow(): void {
  const one = chat.value
  const field = one && fields.draftFor(identity(one.id))
  if (!one || !field || parts.take()) return
  parts.view(undefined)
  const files = field.references.flatMap((ref) => (ref.kind === 'file' ? [String(ref.entry)] : []))
  const row: Own = { kind: 'own', text: field.text, carried: { ...carriedBy({ ...one, ticket: '', from: undefined }), files } }
  one.brief = nextBrief(one.brief)
  field.text = ''
  field.references = []
  if (spot.value === undefined) run.send(one, row)
  else branchOff(one, spot.value, row)
  focus()
}
/** Ab einer eigenen Nachricht: Sie steht zum Ändern wieder im Feld. */
function branch(index: number): void {
  const row = chat.value?.messages[index]
  spot.value = index
  if (row?.kind === 'own') return reuse(row.text)
  focus()
}
/** Ein Zweig nimmt den Verlauf bis zu dieser Antwort mit; der alte Chat bleibt, wie er ist. */
function branchOff(from: Chat, at: number, row: Own): void {
  const base = entry({ name: row.text.split('\n')[0] ?? '', target: from.target, model: from.model, effort: from.effort, profile: from.profile })
  const one: Chat = { ...base, ...blank(), state: 'waiting', ago: 0, filled: Math.round(from.filled / 2), messages: from.messages.slice(0, from.messages[at]?.kind === 'own' ? at : at + 1).map((one) => ({ ...one })), branches: [{ id: from.id, name: firstLine(from) }] }
  from.branches.push({ id: one.id, name: base.name })
  chats.value = [one, ...chats.value]
  open.value = one.id
  const now = chats.value[0]
  if (now) run.send(now, row)
}
/** Die Daumen und „Bring mich auf Stand“ senden sofort; dafür sind sie da. */
function judge(text: string): void {
  if (chat.value) run.send(chat.value, { kind: 'own', text })
}
function withdraw(index: number): void {
  const one = chat.value
  const back = one && run.withdraw(one, index)
  const field = one && fields.draftFor(identity(one.id))
  if (!back || !field) return
  field.text = [back.text, field.text.trim()].filter(Boolean).join('\n\n')
  focus()
}
function pull(): void {
  const one = chat.value
  if (!one) return
  const name = `#15 ${firstLine(one)}`
  one.changes = []
  one.messages.push({ kind: 'wake', text: w.linked.pulled(name) }, { kind: 'own', text: '', carried: { from: undefined, files: [], ticket: '', items: [`${w.find.one.pulls} ${name}`] } })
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
  <div class="schirm" :class="{ geraet: phoneSized }">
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
    <component :is="aside ? 'section' : 'main'" v-if="current" class="chat native-chat" :aria-label="firstLine(current)">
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
      <div v-if="terminal" class="konsole">&gt; claude<template v-for="(one, index) in chat!.messages" :key="index"><br />{{ one.kind === 'own' ? '> ' : '' }}{{ 'text' in one ? one.text : '' }}</template></div>
      <div v-else ref="scroller" class="verlauf">
        <template v-if="draft && step">
          <Verlauf :rows="[{ kind: 'own', text: draft.text, carried: carriedBy(draft) }]" pending :words="w" :touch="phoneSized" :running="false" />
          <p class="schritt">
            <span class="spinner small" aria-hidden="true"></span> {{ phone.startSteps.steps[step] }}
            <button type="button" class="button quiet" @click="cancel">{{ w.cancel }}</button>
          </p>
        </template>
        <Vorschau v-if="parts.viewed.value" :row="parts.viewed.value" :words="w" :touch="phoneSized" :count="chat?.brief.notes.length ?? 0" @note="note" @accept="parts.accept(parts.viewed.value.id)" @close="parts.view(undefined)" />
        <Verlauf v-else-if="chat" :rows="chat.messages" :words="w" :touch="phoneSized" :running="chat.state === 'running'" :waits="chat.waits" :spot="spot" :asks="!!chat.asked || chat.state === 'unclear'" @quote="quote" @branch="branch" @judge="judge" @steer="run.steer(chat, $event)" @withdraw="withdraw" @reuse="reuse" @choose="parts.choose" @answer="parts.answer" @intent="parts.start" @decline="parts.decline" @view="parts.view" @accept="parts.accept" />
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
          :device="phoneSized ? 'handy' : 'rechner'"
          :menu-open="scene.includes('menue') || scene === 'suche'"
          :recipients="recipients"
          :running="chat?.state === 'running'"
          :spot="spotText"
          :asked="chat?.asked"
          :shows="scene === 'verknuepft' ? 'files' : undefined"
          @interrupt="chat && run.interrupt(chat)"
          :intent="parts.intent.value"
          @away="parts.end"
          @goto="parts.goTo"
          @end="spot = undefined"
          @decide="chat && run.decide(chat, $event)"
          @release="chat?.released.push($event)"
          @open="show"
          @pull="pull"
          :typed="scene === 'suche' ? 'csv' : ''"
          :inside="inside"
          :filled="chat?.filled ?? 0"
          @compact="compact"
          @fork="fork"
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
  </div>
</template>

<style scoped>
.schirm {
  height: 100vh;
  container: schirm / inline-size;
}
/* Ein Handy mit 390 px, damit der Entwurf am Rechner zu sehen ist; am Handy selbst füllt es den Schirm. */
.schirm.geraet {
  width: min(390px, 100vw);
  height: min(844px, 100vh);
  margin: auto;
  outline: 1px solid var(--line-strong);
}
.fenster {
  position: relative;
  display: grid;
  grid-template-columns: 252px minmax(0, 1fr);
  grid-template-rows: minmax(0, 1fr);
  height: 100%;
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
@container schirm (max-width: 760px) {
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
