<script setup lang="ts">
/**
 * Der eine Composer für Rechner, Seitenleiste und Handy: Was er zeigt, sagen Ort, Gerät und Umfeld (`einsatz.ts`). Aufbau
 * wie am Handy: der Ort über dem Text, Angaben darunter, Rechte und Modell zuletzt. Den Kern stellt der Composer der App;
 * Plus-Menü und Angaben setzt der Entwurf von außen ein. Nach dem Senden bleibt dasselbe Feld stehen.
 */
import { Bot, Eye, EyeOff, Folder, GitFork, ListTodo, MessageSquare, Square, SquareTerminal, Ticket, X } from '@lucide/vue'
import { computed, nextTick, onBeforeUnmount, onMounted, ref, shallowRef, useTemplateRef, watch } from 'vue'
import { entryPath, sessionIdFrom } from '@src/shared/brands'
import type { NativeCapabilities } from '@src/shared/sessions/native-provider'
import { remoteText } from '@src/shared/i18n/remote'
import { useDomEvent } from '@src/renderer/src/composables/use-dom-event'
import { currentLanguage, useMessages } from '@src/renderer/src/composables/use-i18n'
import { useNativeChatStore } from '@src/renderer/src/stores/native-chat'
import NativeComposer from '@src/renderer/src/components/sessions/NativeComposer.vue'
import { handover, models, providerOf, setShares, targets, withTarget, type DraftEntry, type HandoverPart, type TargetId } from './entwuerfe'
import Angaben from './Angaben.vue'
import { briefText, filledFields, withKind, type Brief, type FieldId } from './auftrag'
import { GERAETE, ORTE, QUICK_IN_CHAT, UMFELDER, type QuickId, type Umfeld } from './einsatz'
import Mehr from './Mehr.vue'
import ImChat from './ImChat.vue'
import type { Inside, Part } from './mitgegeben'
import type { texts } from './texte'
import Wahl from './Wahl.vue'

const props = defineProps<{ entry: DraftEntry; words: (typeof texts)['de']; started: boolean; sending: boolean; blocked: boolean; device: keyof typeof GERAETE; menuOpen?: boolean; typed?: string | undefined; inside: Inside; filled: number; /** Chats, in die sich statt eines neuen schreiben lässt. */ recipients?: readonly { id: string; name: string }[]; /** Der Agent arbeitet: Ohne Text steht statt „Senden“ „Unterbrechen“. */ running?: boolean; /** Die Antwort, ab der abgezweigt wird. */ spot?: string | undefined; asked?: { text: string; what: string } | undefined; /** Eine eigene Antwort oder Rückfrage zu einer Entscheidung. */ intent?: { kind: 'own' | 'ask'; title: string } | undefined; /** Diese Reihe steht gleich offen. */ shows?: Part | undefined }>()
const emit = defineEmits<{ send: []; empty: []; compact: []; fork: []; interrupt: []; end: []; away: []; goto: [id: string]; decide: [allowed: boolean]; release: [name: string]; open: [id: string]; pull: []; change: [part: Partial<DraftEntry>] }>()
const language = currentLanguage()
const phone = remoteText(language)
const messages = useMessages()
const id = sessionIdFrom(props.entry.id)!
const draft = useNativeChatStore().draftFor(id)
type Options = NonNullable<typeof draft.options>
/** Was im Feld steht, gehört dem Entwurf. Solange er unterwegs ist, bleibt es leer; ein Nachtrag bleibt stehen. */
if (!props.started && !props.sending) {
  draft.text = props.entry.text
  draft.references = props.entry.files.map((path) => ({ kind: 'file' as const, entry: entryPath(path) }))
}
draft.options = { model: props.entry.model, effort: props.entry.effort, profile: props.entry.profile } as Options
const capabilities = computed((): NativeCapabilities => ({
  version: '1',
  models: models[providerOf(props.entry)],
  profiles: ['read-only', 'approval'],
  features: { stream: 'confirmed', sandbox: 'confirmed', 'file-approval': 'confirmed', 'command-approval': 'confirmed', skills: 'confirmed', references: 'confirmed', attachments: 'confirmed' }
}))
watch(
  () => [draft.text, draft.references.length, draft.options?.model, draft.options?.effort, draft.options?.profile],
  () => {
    if (props.started || props.sending) return
    const files = draft.references.flatMap((one) => (one.kind === 'file' ? [String(one.entry)] : []))
    const { model = '', effort = null, profile = 'read-only' } = (draft.options ?? {}) as Partial<DraftEntry>
    emit('change', { text: draft.text, files, model, effort, profile })
  }
)
// Ein anderer Anbieter bringt sein Modell mit; der Composer der App liest es aus seinem Entwurf.
watch(
  () => props.entry.model,
  (model) => model !== draft.options?.model && (draft.options = { ...draft.options, model, effort: props.entry.effort } as Options)
)
const provider = computed(() => providerOf(props.entry) as NonNullable<InstanceType<typeof NativeComposer>['$props']['draftProvider']>)
const unfolded = ref(false)
const parts: HandoverPart[] = ['ask', 'latest', 'files']
const partWords = computed(() => messages.value.nativeContinuation.fromSession.part)
const given = computed(() => parts.filter((part) => props.entry.from?.parts.includes(part)))
function togglePart(part: HandoverPart): void {
  const { from } = props.entry
  if (from) emit('change', { from: { ...from, parts: parts.filter((one) => (one === part) !== from.parts.includes(one)) } })
}
const canSend = computed(
  () => !props.sending && !props.blocked && !props.entry.lapsed && !!(draft.text.trim() || draft.references.length || props.entry.brief.items.length || props.entry.brief.notes.length || filledFields(props.entry.brief).length)
)
const folders = computed(() => [
  { value: 'main', name: phone.folders.main },
  { value: 'worktree', name: phone.folders.worktree },
  { value: 'suche', name: props.words.worktree('suche') }
])
const tickets = [
  { value: '', name: props.words.noTicket },
  { value: '01', name: '#01 Anmeldung prüfen' },
  { value: '02', name: '#02 CSV-Export' },
  { value: '03', name: '#03 Suche beschleunigen' }
]
/** Was `@` und `/` anbieten, erfunden. */
const catalog = {
  files: () => Promise.resolve({ value: ['docs/aufbau.md', 'src/anmeldung/sitzung.ts', 'src/export/bericht.ts'].map((path) => entryPath(path)) }),
  skills: () => Promise.resolve({ value: ['bericht-schreiben', 'tests-ausfuehren'] })
}
const field = useTemplateRef('field')
const focus = () => field.value?.focus()
defineExpose({ focus, showContext: () => (linked.value = linked.value === 'context' ? undefined : 'context') })

const machine = computed(() => GERAETE[props.device])
const place = computed(() => ORTE[props.started ? 'chat' : 'neu'])
const around = computed((): Umfeld => UMFELDER[props.entry.around])
const details = useTemplateRef('details')
const frame = useTemplateRef('frame')
/** Hier hinein setzt der Entwurf die Angaben: zwischen Text und Knopfleiste des echten Composers. */
const nest = shallowRef<HTMLElement>()
const plus = shallowRef<HTMLButtonElement>()
/** Neben „Senden“: Hier erscheint „Unterbrechen“. */
const end = shallowRef<HTMLElement>()
const open = ref(false)
/**
 * Offen ist der Composer, sobald jemand hineinschreibt oder etwas wählt. Plus, Senden und die Zähler wecken ihn nicht schon
 * mit dem Fokus: Sonst spränge der Knopf unter dem Finger weg, und der erste Tipp ginge verloren.
 */
const awake = ref(false)
function wake({ target }: FocusEvent): void {
  if (!(target instanceof Element)) return
  if (!target.closest('.add, .send, .anfaenge, .im-chat, .gewaehlt, .halt, .frage') && !awake.value) {
    awake.value = true
    woke = performance.now()
  }
  // In einer wischbaren Reihe kommt ein angeschnittener Knopf mit dem Fokus ganz herein.
  if (target.closest('.anfaenge, .ziel')) target.scrollIntoView({ block: 'nearest', inline: 'center' })
}
/**
 * Eben erst aufgegangen: Das Feld ist unter dem Finger weggerutscht, und iOS schickt den Rest des Tipps an die neue Stelle. Er nimmt
 * weder den Fokus noch löst er dort etwas aus, wie im Composer der Handyseite (`keepFocus`, `useTapGuard`).
 */
let woke = -Infinity
let touched = -Infinity
/** Noch derselbe Tipp: Seit dem Öffnen kam kein neuer, und er ist keine Sekunde her. */
const fresh = () => touched <= woke && woke - touched < 700 && performance.now() - woke < 700
useDomEvent('document', 'pointerdown', () => (touched = performance.now()), { capture: true })
function keepFocus(event: MouseEvent): void {
  if (event.target instanceof Element && !event.target.closest('textarea, select, input')) event.preventDefault()
}
function guard(event: MouseEvent): void {
  if (!fresh() || !(event.target instanceof Element) || event.target.closest('textarea')) return
  event.preventDefault()
  event.stopPropagation()
}
// Ging der Fokus dabei doch verloren, schließt erst der nächste Tipp daneben.
useDomEvent('document', 'pointerdown', ({ target }) => target instanceof Node && !whole.value?.contains(target) && awake.value && window.setTimeout(() => window.setTimeout(settle, 250)), { capture: true })
/** Ein gedrückter Finger zielt noch auf etwas: Erst wenn er loslässt, geht der Composer zu. Sonst rutschte das Ziel weg. */
let pressed = false
useDomEvent('document', 'mousedown', () => (pressed = true), { capture: true })
useDomEvent('document', 'mouseup', () => (pressed = false), { capture: true })
const whole = useTemplateRef('whole')
function settle(): void {
  if (fresh()) return
  if (!whole.value?.contains(document.activeElement)) awake.value = false
}
function rest({ relatedTarget }: FocusEvent): void {
  if (relatedTarget instanceof Node && whole.value?.contains(relatedTarget)) return
  if (pressed) document.addEventListener('mouseup', () => window.setTimeout(settle), { once: true })
  else window.setTimeout(settle)
}
/** Was gerade geschah und nicht von selbst vorgelesen wird. */
const said = ref('')
/** Welches Feld der Reihe über dem Composer offen ist. Am Handy verdeckt es den Verlauf, darum geht es beim Schreiben zu. */
const linked = ref<Part | undefined>(props.shows)
watch(() => draft.text, () => GERAETE[props.device].touch && (linked.value = undefined))
const quick = computed(() => (props.started ? QUICK_IN_CHAT : UMFELDER[props.entry.around].quick))
/** Eine Schnellaktion füllt das Feld, sie sendet nicht; was schon dasteht, bleibt davor. */
function fill(id: QuickId): void {
  open.value = false
  const { text } = props.words.quick[id]
  if (!draft.text.includes(text)) draft.text = [draft.text.trim(), text].filter(Boolean).join('\n\n')
  if (id === 'ticket') setBrief({ ...props.entry.brief, writes: true })
  said.value = ''
  void nextTick(() => {
    focus()
    said.value = props.words.quick.filled
  })
}
const files = computed(() => draft.references.flatMap((one) => (one.kind === 'file' ? [String(one.entry)] : [])))
function toggleFile(path: string): void {
  const at = draft.references.findIndex((one) => one.kind === 'file' && String(one.entry) === path)
  if (at < 0) draft.references.push({ kind: 'file', entry: entryPath(path) })
  else draft.references.splice(at, 1)
}
/** Noch einmal mitgeben, was der Chat schon kennt: Datei als Datei, alles andere mit seinem Wort. */
function again(part: Part, name: string): void {
  linked.value = undefined
  if (part === 'files' || part === 'changes') {
    if (!files.value.includes(name)) toggleFile(name)
  } else if (part !== 'branches' && part !== 'context') {
    const item = `${props.words.find.one[part]} ${name}`
    const { brief } = props.entry
    if (!brief.items.includes(item)) setBrief({ ...brief, items: [...brief.items, item] })
  }
  void nextTick(focus)
}
async function paste(): Promise<void> {
  open.value = false
  const text = await navigator.clipboard?.readText().catch(() => '')
  if (text) draft.text = [draft.text.trim(), text].filter(Boolean).join('\n\n')
  void nextTick(focus)
}
/** Ein neuer Chat, ein Terminal oder ein Chat, den es schon gibt. */
const receivers = computed(() => [
  { value: 'chat', name: props.words.newChat },
  ...(machine.value.terminal ? [{ value: 'terminal', name: props.words.newTerminal }] : []),
  ...(props.recipients ?? []).map(({ id, name }) => ({ value: id, name }))
])
const receive = (value: string) => emit('change', value === 'chat' || value === 'terminal' ? { kind: value, to: undefined } : { kind: 'chat', to: value })
/** Im Lauf teilen sich „Unterbrechen“ und „Senden“ einen Platz, wie am Handy: Senden geht vor, sobald etwas dasteht. */
const stops = computed(() => !!props.running && !canSend.value)
const hint = computed(() => {
  if (props.intent) return props.intent.kind === 'own' ? phone.ownAnswer : messages.value.interactions.chat.ask
  if (props.asked) return phone.ownAnswer
  if (props.spot) return phone.tree.thought
  return props.running ? phone.followUp : undefined
})
/** Was offen ist, geht mit jeder Nachricht mit, solange der Schalter an ist (remote-control/353). */
function share(): void {
  const on = !props.entry.brief.seen
  setShares(on)
  setBrief({ ...props.entry.brief, seen: on ? around.value.seen : undefined })
}
const setBrief = (brief: Brief) => emit('change', { brief })
/** Der echte Plus-Knopf öffnet das Menü; von dort geht es weiter in die Dateisuche der App. */
let through = false
function press(event: MouseEvent): void {
  if (event.defaultPrevented || through || !(event.target instanceof Element) || !plus.value?.contains(event.target)) return
  event.stopPropagation()
  event.preventDefault()
  linked.value = undefined
  open.value = !open.value
  if (!open.value) plus.value.focus()
}
function upload(): void {
  open.value = false
  focus()
  frame.value?.querySelector<HTMLInputElement>('input[type="file"]')?.click()
}
async function skills(): Promise<void> {
  open.value = false
  // Erst wenn das Menü weg ist: Sein Verschwinden nimmt den Fokus mit, und die Auswahl der App schlösse sich wieder.
  await nextTick()
  through = true
  plus.value?.click()
  through = false
  await nextTick()
  void nextTick(() => frame.value?.querySelectorAll<HTMLElement>('.picker .tabs button')[1]?.click())
}
function addField(id: FieldId): void {
  open.value = false
  if (!(id in props.entry.brief.fields)) setBrief({ ...props.entry.brief, fields: { ...props.entry.brief.fields, [id]: '' } })
  void nextTick(() => details.value?.focus(id))
}
function start(kind: Parameters<typeof withKind>[1]): void {
  setBrief(withKind(props.entry.brief, kind))
  void nextTick(focus)
}
/** Am Handy beginnt Enter eine neue Zeile; der Composer der App sendet damit. */
function keys(event: KeyboardEvent): void {
  // Esc beendet das Ziel, solange nichts anderes offen ist, das Esc selbst schließt.
  if (event.key === 'Escape' && (props.intent || props.spot) && !open.value && event.target instanceof HTMLTextAreaElement && !event.target.dataset['field'] && !frame.value?.querySelector('.picker, .option-popover')) {
    event.stopPropagation()
    event.preventDefault()
    return emit('away')
  }
  if (event.key === 'Enter' && machine.value.enter === 'line' && event.target instanceof HTMLTextAreaElement && !event.target.dataset['field']) event.stopPropagation()
}
const starters = computed(() => place.value.starters && !props.sending && !props.entry.from && !props.entry.brief.kind)
/** Eine fertige Änderung verträgt sich nicht mit „Nur lesen“. Rechte ändert nur der Nutzer, darum steht der Weg daneben. */
const locked = computed(() => (props.entry.brief.result === 'change' || (props.entry.brief.writes && !!draft.text.trim())) && draft.options?.profile === 'read-only' && !props.sending)
const allow = () => void (draft.options = { ...draft.options, profile: 'approval' } as Options)
/** Alles, was hinausgeht, in der Reihenfolge, in der der Agent es liest. */
const outgoing = computed(() => {
  const { from, ticket, brief } = props.entry
  const w = props.words
  const before = props.started
    ? []
    : [
        from && given.value.length && [`${w.from} ${from.title}`, ...given.value.map((part) => `${partWords.value[part]}: ${handover[language][part]}`)].join('\n'),
        ticket && `${w.ticket} #${ticket}`
      ]
  return [...before, files.value.length && `${w.find.kinds.files}: ${files.value.join(', ')}`, draft.text.trim(), briefText(brief, w.brief)].filter(Boolean).join('\n\n')
})
/** In Ruhe in einer Zeile, was gewählt ist: Die Kapsel verdeckt es, hinaus geht es trotzdem. */
const chosen = computed(() => {
  const { brief, from } = props.entry
  const details = filledFields(brief).length
  const things = brief.items.length + (brief.seen ? 1 : 0) + (from && !props.started ? 1 : 0)
  const w = props.words
  return [brief.kind && w.brief.kinds[brief.kind], details && w.details(details), files.value.length && (files.value.length === 1 ? w.file : w.files(files.value.length)), brief.notes.length && w.notes(brief.notes.length), things && w.things(things), locked.value && w.readOnly].filter(Boolean).join(' · ')
})
onMounted(() => {
  plus.value = frame.value?.querySelector<HTMLButtonElement>('button.add') ?? undefined
  const actions = frame.value?.querySelector('.actions')
  const div = document.createElement('div')
  actions?.before(div)
  nest.value = div
  end.value = actions instanceof HTMLElement ? actions : undefined
  const text = frame.value?.querySelector('.editor textarea')
  const usual = text?.getAttribute('placeholder') ?? ''
  watch(hint, (now) => text?.setAttribute('placeholder', now ?? usual), { immediate: true, flush: 'post' })
  // Der Knopf der App nennt noch die Dateisuche; hier öffnet er das Menü.
  for (const [name, value] of Object.entries({ 'aria-haspopup': 'dialog', 'aria-label': props.words.brief.open, title: props.words.brief.open })) plus.value?.setAttribute(name, value)
  plus.value?.removeAttribute('aria-controls')
  if (props.menuOpen) window.setTimeout(() => (open.value = true), 300)
})
onBeforeUnmount(() => nest.value?.remove())
watch([open, plus], () => plus.value?.setAttribute('aria-expanded', String(open.value)), { flush: 'post' })
watch(
  () => props.sending,
  (now) => plus.value && ((plus.value.disabled = now), now && (open.value = false)),
  { flush: 'post' }
)
</script>

<template>
  <div ref="whole" class="composer" :class="{ entwurf: !started, touch: machine.touch, wach: awake, offen: open, ruht: !canSend && !chosen && !entry.ticket, steht: !!draft.text, haelt: stops }" @focusin="wake" @focusout="rest">
    <p class="visually-hidden" role="status">{{ said }}</p>
    <section v-if="entry.from && !started && !sending" class="herkunft" :aria-label="words.from">
      <p class="quelle">
        <span>{{ words.from }} <strong>{{ entry.from.title }}</strong></span>
      </p>
      <div class="teile">
        <label v-for="part in parts" :key="part"><input type="checkbox" :checked="entry.from.parts.includes(part)" @change="togglePart(part)" /> {{ partWords[part] }}</label>
      </div>
      <div v-if="given.length" class="text" :class="{ whole: unfolded }">
        <p v-for="part in given" :key="part">{{ handover[language][part] }}</p>
      </div>
      <button v-if="given.length" type="button" class="button quiet mehr" :aria-expanded="unfolded" @click="unfolded = !unfolded">
        {{ unfolded ? words.showLess : words.showAll }}
      </button>
    </section>
    <slot name="notice" />
    <div v-if="locked" class="sperre">
      <span>{{ words.readOnly }}</span>
      <button type="button" class="button" @click="(allow(), focus())">{{ words.allow }}</button>
    </div>
    <div v-if="starters" class="anfaenge vorschlaege" role="group" :aria-label="words.starters">
      <button v-for="kind in around.kinds" :key="kind" type="button" class="button" @click="start(kind)">{{ words.brief.kinds[kind] }}</button>
    </div>
    <div v-if="asked" class="frage" role="group" :aria-label="asked.text">
      <p>{{ asked.text }} <code>{{ asked.what }}</code></p>
      <button type="button" class="button quiet" @click="emit('decide', false)">{{ words.ask.deny }}</button>
      <button type="button" class="button" @click="emit('decide', true)">{{ words.ask.allow }}</button>
    </div>
    <ImChat v-if="place.inside" v-model:open="linked" :inside="inside" :filled="filled" :words="words" :touch="machine.touch" @again="again" @release="emit('release', $event)" @branch="((linked = undefined), emit('open', $event))" @goto="((linked = undefined), emit('goto', $event))" @pull="((linked = 'pulls'), emit('pull'))" @compact="((linked = undefined), emit('compact'))" @fork="emit('fork')" />
    <div v-if="intent" class="zweig">
      <ListTodo :size="14" aria-hidden="true" /> <span class="truncate">{{ intent.kind === 'own' ? messages.interactions.chat.own : messages.interactions.chat.ask }} · {{ intent.title }}</span>
      <button type="button" class="icon-button" :aria-label="words.cancel" :title="words.cancel" @click="emit('away')"><X :size="14" aria-hidden="true" /></button>
    </div>
    <div v-if="spot" class="zweig">
      <GitFork :size="14" aria-hidden="true" /> <span class="truncate">{{ phone.tree.at(spot) }}</span>
      <button type="button" class="icon-button" :aria-label="words.cancel" :title="words.cancel" @click="emit('end')"><X :size="14" aria-hidden="true" /></button>
    </div>
    <button v-if="chosen" type="button" class="gewaehlt" @click="focus"><span class="truncate">{{ chosen }}</span></button>
    <div ref="frame" class="rahmen" @mousedown="keepFocus" @click.capture="((guard($event), press($event)))" @keydown.capture="keys">
      <div v-if="place.place || around.seen" class="ziel">
        <template v-if="place.place">
        <Wahl :label="words.to" :icon="entry.kind === 'chat' ? MessageSquare : SquareTerminal" :value="entry.to ?? entry.kind" :options="receivers" :differs="!!entry.to || entry.kind !== 'chat'" :disabled="sending" @pick="receive" />
        <template v-if="!entry.to">
        <Wahl :label="phone.folder" :icon="Folder" :value="entry.folder" :options="folders" :differs="entry.folder !== 'main'" :disabled="sending" @pick="emit('change', { folder: $event as DraftEntry['folder'] })" />
        <Wahl :label="words.target" :icon="Bot" :value="entry.target" :options="targets" :differs="entry.target !== 'claude:privat'" :disabled="sending" @pick="emit('change', { ...withTarget(entry, $event as TargetId), lapsed: undefined })" />
        <Wahl :label="words.ticket" :icon="Ticket" :value="entry.ticket" :options="tickets" :empty="words.ticket" :differs="!!entry.ticket" :disabled="sending" @pick="emit('change', { ticket: $event })" />
        </template>
        <button v-if="entry.kind === 'terminal' && !canSend && !sending && !entry.lapsed" type="button" class="button ohne" @click="emit('empty')">{{ words.startEmpty }}</button>
        </template>
        <button v-if="around.seen && !entry.to" type="button" class="teilen" :class="{ an: !!entry.brief.seen }" :aria-pressed="!!entry.brief.seen" :aria-label="`${words.share}: ${around.seen}`" :title="`${words.share}: ${around.seen}`" @click="share">
          <component :is="entry.brief.seen ? Eye : EyeOff" :size="14" aria-hidden="true" /> <span class="truncate">{{ around.seen }}</span>
        </button>
      </div>
      <NativeComposer
        ref="field"
        :session-id="id"
        cwd="/beispiel/nordlicht"
        :active-pane="true"
        :catalog="catalog"
        :snapshot="undefined"
        :capabilities="capabilities"
        :draft-provider="provider"
        :can-send="canSend"
        :busy="sending"
        :waits="sending"
        :dropped-path="() => undefined"
        @submit="emit('send')"
      />
      <Teleport v-if="nest" :to="nest"><Angaben v-if="!sending" ref="details" :brief="entry.brief" :words="words" @change="setBrief" @leave="focus" /></Teleport>
      <Teleport v-if="end && stops" :to="end"><button type="button" class="button halt" :aria-label="words.interrupt" :title="words.interrupt" @click="emit('interrupt')"><Square aria-hidden="true" /></button></Teleport>
      <Mehr
        v-if="open && plus"
        :anchor="plus"
        :brief="entry.brief"
        :place="place"
        :words="words"
        :outgoing="outgoing"
        :touch="machine.touch"
        @change="setBrief"
        :quick="quick"
        :files="files"
        :ticket="started ? '' : entry.ticket"
        :typed="typed"
        @files="upload"
        @file="toggleFile"
        @ticket="emit('change', { ticket: $event })"
        @quick="fill"
        @paste="paste"
        @skills="skills"
        @field="addField"
        @dismiss="open = false"
      />
    </div>
  </div>
</template>

<style scoped>
.composer {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 8px;
}
/* Ort und Feld teilen sich einen Rahmen, wie am Handy. */
.rahmen {
  border: 1px solid var(--composer-edge);
  border-radius: var(--composer-radius);
  background: var(--composer-background);
}
.rahmen:focus-within {
  border-color: var(--field-line);
}
.rahmen :deep(form) {
  border: 0;
  background: transparent;
}
.entwurf .rahmen :deep(form) {
  padding-top: 4px;
}
/* Im Entwurf nennt die Zeile darüber den Ordner; danach ändert er sich nicht mehr und steht nicht im Feld (Nutzer, 2. Januar 2027). */
.rahmen :deep(.session-folder) {
  display: none;
}
.ziel {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 2px 4px;
  padding: 7px 8px 0;
}
.teilen {
  display: inline-flex;
  min-width: 0;
  max-width: 100%;
  height: 28px;
  min-height: 0;
  align-items: center;
  gap: 5px;
  padding: 0 7px;
  color: var(--composer-label);
  font: inherit;
  font-size: var(--text-s);
  background: none;
  border: 0;
  border-radius: var(--radius-m);
  cursor: pointer;
}
.teilen:hover {
  background: var(--composer-control);
}
.teilen.an {
  color: var(--text);
}
.touch .teilen {
  flex: none;
  height: 44px;
}
.ohne {
  height: 28px;
  min-height: 0;
  padding-block: 0;
  margin-inline-start: auto;
  font-size: var(--text-s);
}
.herkunft {
  padding: 9px 14px 7px;
  border: 1px solid var(--line);
  border-radius: var(--radius-l);
  background: var(--surface);
  font-size: var(--text-s);
}
.herkunft p {
  margin: 0;
}
.quelle {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.teile {
  display: flex;
  flex-wrap: wrap;
  gap: 0 16px;
  margin: 2px 0 4px;
}
.teile label {
  display: inline-flex;
  min-height: 24px;
  align-items: center;
  gap: 6px;
}
.teile input {
  margin: 0;
}
.text {
  display: -webkit-box;
  overflow: hidden;
  color: var(--muted);
  overflow-wrap: anywhere;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}
.text.whole {
  display: grid;
  gap: 6px;
  max-height: 30vh;
  overflow: auto;
}
.mehr {
  margin-inline-start: -11px;
  font-size: var(--text-s);
}
/* Nur in Ruhe zu sehen; offen stehen Angaben und Chips selbst da. */
.gewaehlt {
  display: none;
  min-width: 0;
  padding: 0 14px;
  color: var(--text);
  font: inherit;
  font-size: var(--text-s);
  text-align: left;
  background: none;
  border: 0;
  cursor: pointer;
}
.touch:not(.wach, .offen) .gewaehlt {
  display: flex;
  min-height: 44px;
  align-items: center;
}
/* Auf schmalen Handys gibt die Modellwahl nach, statt unter „Senden“ zu geraten. */
.touch .rahmen :deep(.native-options > .selection) {
  flex: 0 1 auto;
  flex-wrap: nowrap;
  max-width: calc(100% - 48px);
  overflow: hidden;
  white-space: nowrap;
}
@media (max-width: 374px) {
  .touch .rahmen :deep(:is(.access .truncate, .selection .level)) {
    display: none;
  }
}
/* Ist die Bildschirmtastatur offen, rollen die Angaben; Senden bleibt sichtbar. */
@media (max-height: 560px) {
  /* Fünf Zeilen Verlauf bleiben lesbar (remote-control/351): Beim Schreiben tritt die Reihe zurück. */
  .touch.wach .im-chat:not(:has(.feld)),
  .touch .vorschlaege {
    display: none;
  }
  .touch .rahmen :deep(.angaben) {
    max-height: 100px;
    overflow-y: auto;
  }
}
/* „Unterbrechen“ steht auf dem Platz von „Senden“. */
.haelt .rahmen :deep(.actions > .send) {
  display: none;
}
.rahmen :deep(.actions > .halt) {
  order: 9;
  width: 26px;
  border-radius: 50%;
  color: var(--text);
  background: var(--composer-control);
}
.frage,
.zweig {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  padding: 8px 8px 8px 14px;
  border: 1px solid var(--line-strong);
  border-radius: var(--radius-l);
  background: var(--surface);
  font-size: var(--text-m);
}
.frage p {
  flex: 1 1 200px;
  margin: 0;
  overflow-wrap: anywhere;
}
.zweig {
  flex-wrap: nowrap;
  padding-block: 2px;
  font-size: var(--text-s);
}
.zweig span {
  flex: 1;
  min-width: 0;
}
.touch .frage p {
  flex-basis: 100%;
}
.touch .frage .button {
  flex: 1;
  height: 44px;
}
.touch .zweig .icon-button {
  width: 44px;
  height: 44px;
}
/* „Was ich gerade sehe“ steht im Menü am Plus; ein zweiter Knopf dafür entfällt. */
.rahmen :deep(.glance) {
  display: none;
}
.anfaenge {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.anfaenge .button {
  border-radius: 14px;
}
.touch .anfaenge .button {
  border-radius: 22px;
}
.anfaenge .button,
.sperre .button {
  height: 28px;
  min-height: 0;
  padding: 0 11px;
  font-size: var(--text-s);
}
/* Am Handy eine Zeile, die sich wischen lässt, statt zwei. */
.touch .anfaenge {
  flex-wrap: nowrap;
  overflow-x: auto;
  margin-inline: calc(-1 * var(--rand, 20px));
  padding-inline: var(--rand, 20px);
  scrollbar-width: none;
}
.touch .anfaenge .button {
  flex: none;
}
.sperre {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 4px 12px;
  padding-left: 14px;
  font-size: var(--text-s);
}
/* Plus und Senden stehen in runden Flächen; die Form kommt vom Handy (remote-control/231). */
.rahmen :deep(:is(.actions > .add, .actions > .send)) {
  border-radius: 50%;
}
.rahmen :deep(.actions > .add) {
  color: var(--text);
  background: var(--composer-control);
}
/* Am Handy: Ziele ab 44 px, Schrift ab 16 px (sonst vergrößert iOS die Seite), keine Zeile niedriger. */
.touch :is(.anfaenge .button, .sperre .button) {
  height: 44px;
  padding-inline: 14px;
  font-size: var(--text-m);
}
.touch .ziel :deep(.wahl) {
  height: 44px;
}
.touch .ziel {
  flex-wrap: nowrap;
  overflow-x: auto;
  scrollbar-width: none;
}
.touch .ziel :deep(.wahl) {
  flex: none;
}
.touch .rahmen {
  border-radius: 24px;
}
.touch .rahmen :deep(:is(.editor textarea, .angabe textarea)) {
  min-height: 44px;
  padding-block: 10px;
  font-size: 16px;
}
.touch .rahmen :deep(.actions > .button),
.touch .rahmen :deep(.actions .button.small),
.touch .rahmen :deep(.weg),
.touch .rahmen :deep(li) {
  min-width: 44px;
  height: 44px;
}
.touch .rahmen :deep(.actions svg) {
  width: 18px;
  height: 18px;
}
/*
 * In Ruhe eine Kapsel mit einer Zeile: Plus, Text, Senden. Sie öffnet sich mit dem Fokus. Am Rechner nur, solange nichts
 * dasteht; am Handy immer, denn dort zählt die Höhe.
 */
.composer:is(.touch, .ruht):not(.wach, .offen) {
  & :is(.ziel, .sperre, .vorschlaege) {
    display: none;
  }
  & .rahmen {
    border-radius: 28px;
  }
  & .rahmen :deep(form) {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 5px;
  }
  & .rahmen :deep(.actions) {
    display: contents;
  }
  & .rahmen :deep(.actions > *) {
    order: 3;
  }
  & .rahmen :deep(.actions > .add) {
    order: -1;
  }
  & .rahmen :deep(.actions > :not(.add, .send, .halt)),
  & .rahmen :deep(form > :not(.editor, .actions)) {
    display: none;
  }
  & .rahmen :deep(.editor) {
    flex: 1;
    min-width: 0;
  }
  & .rahmen :deep(.editor textarea::placeholder) {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  & .rahmen :deep(.editor textarea) {
    text-overflow: ellipsis;
    height: calc(1lh + 4px);
    overflow: hidden;
  }
  & .rahmen :deep(:is(.add, .send, .halt)) {
    width: 36px;
    height: 36px;
  }
}
.composer.touch:not(.wach, .offen) .rahmen :deep(.editor textarea) {
  height: 44px;
}
.composer.touch:not(.wach, .offen) .rahmen :deep(:is(.add, .send, .halt)) {
  width: 44px;
  height: 44px;
}
</style>
