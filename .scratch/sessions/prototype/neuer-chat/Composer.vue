<script setup lang="ts">
/**
 * Der eine Composer für Rechner, Seitenleiste und Handy: Was er zeigt, sagen Ort, Gerät und Umfeld (`einsatz.ts`). Aufbau
 * wie am Handy: der Ort über dem Text, Angaben darunter, Rechte und Modell zuletzt. Den Kern stellt der Composer der App;
 * Plus-Menü und Angaben setzt der Entwurf von außen ein. Nach dem Senden bleibt dasselbe Feld stehen.
 */
import { Bot, FileText, Folder, GitPullRequest, MessageSquare, SquareTerminal, Ticket } from '@lucide/vue'
import { computed, nextTick, onBeforeUnmount, onMounted, ref, shallowRef, useTemplateRef, watch } from 'vue'
import { entryPath, sessionIdFrom } from '@src/shared/brands'
import type { NativeCapabilities } from '@src/shared/sessions/native-provider'
import { remoteText } from '@src/shared/i18n/remote'
import { currentLanguage, useMessages } from '@src/renderer/src/composables/use-i18n'
import { useNativeChatStore } from '@src/renderer/src/stores/native-chat'
import NativeComposer from '@src/renderer/src/components/sessions/NativeComposer.vue'
import { handover, models, providerOf, targets, withTarget, type DraftEntry, type HandoverPart, type TargetId } from './entwuerfe'
import Angaben from './Angaben.vue'
import { briefText, filledFields, withKind, type Brief, type FieldId } from './auftrag'
import { GERAETE, ORTE, QUICK_IN_CHAT, UMFELDER, type Umfeld } from './einsatz'
import Mehr from './Mehr.vue'
import type { texts } from './texte'
import Wahl from './Wahl.vue'

const props = defineProps<{ entry: DraftEntry; words: (typeof texts)['de']; started: boolean; sending: boolean; blocked: boolean; device: keyof typeof GERAETE; menuOpen?: boolean; typed?: string | undefined; inside: { files: string[]; items: string[] }; filled: number }>()
const emit = defineEmits<{ send: []; empty: []; compact: []; fork: []; change: [part: Partial<DraftEntry>] }>()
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
const whole = ref(false)
const parts: HandoverPart[] = ['ask', 'latest', 'files']
const partWords = computed(() => messages.value.nativeContinuation.fromSession.part)
const given = computed(() => parts.filter((part) => props.entry.from?.parts.includes(part)))
function togglePart(part: HandoverPart): void {
  const { from } = props.entry
  if (from) emit('change', { from: { ...from, parts: parts.filter((one) => (one === part) !== from.parts.includes(one)) } })
}
const canSend = computed(
  () => !props.sending && !props.blocked && !props.entry.lapsed && !!(draft.text.trim() || draft.references.length || filledFields(props.entry.brief).length)
)
const folders = computed(() => [
  { value: 'main', name: phone.folders.main },
  { value: 'worktree', name: phone.folders.worktree },
  { value: 'suche', name: props.words.worktree('suche') }
])
const tickets = [
  { value: '', name: props.words.noTicket },
  { value: '01', name: '#01 Anmeldung prüfen' },
  { value: '02', name: '#02 CSV-Export' }
]
/** Was `@` und `/` anbieten, erfunden. */
const catalog = {
  files: () => Promise.resolve({ value: ['docs/aufbau.md', 'src/anmeldung/sitzung.ts', 'src/export/bericht.ts'].map((path) => entryPath(path)) }),
  skills: () => Promise.resolve({ value: ['bericht-schreiben', 'tests-ausfuehren'] })
}
const field = useTemplateRef('field')
const focus = () => field.value?.focus()
defineExpose({ focus, showInside: () => showInside() })

const machine = computed(() => GERAETE[props.device])
const place = computed(() => ORTE[props.started ? 'chat' : 'neu'])
const around = computed((): Umfeld => UMFELDER[props.entry.around])
const details = useTemplateRef('details')
const frame = useTemplateRef('frame')
/** Hier hinein setzt der Entwurf die Angaben: zwischen Text und Knopfleiste des echten Composers. */
const spot = shallowRef<HTMLElement>()
const plus = shallowRef<HTMLButtonElement>()
const open = ref(false)
/** Die Ebene, auf der das Menü beginnt: über die Zähler gleich bei dem, was schon im Chat ist. */
const first = ref<'inside'>()
const quick = computed(() => (props.started ? QUICK_IN_CHAT : UMFELDER[props.entry.around].quick))
/** Eine Schnellaktion füllt das Feld, sie sendet nicht; was schon dasteht, bleibt davor. */
function fill(text: string): void {
  open.value = false
  draft.text = [draft.text.trim(), text].filter(Boolean).join('\n\n')
  void nextTick(focus)
}
const files = computed(() => draft.references.flatMap((one) => (one.kind === 'file' ? [String(one.entry)] : [])))
function toggleFile(path: string): void {
  const at = draft.references.findIndex((one) => one.kind === 'file' && String(one.entry) === path)
  if (at < 0) draft.references.push({ kind: 'file', entry: entryPath(path) })
  else draft.references.splice(at, 1)
}
/** Was der Chat schon hat, als Zähler über dem Feld. */
const counters = computed(() => {
  const { files: given, items } = props.inside
  const { find } = props.words
  const count = (kind: 'tickets' | 'pulls') => items.filter((one) => one.startsWith(find.one[kind])).length
  return [
    { name: find.kinds.files, icon: FileText, count: given.length },
    { name: find.kinds.tickets, icon: Ticket, count: count('tickets') },
    { name: find.kinds.pulls, icon: GitPullRequest, count: count('pulls') }
  ].filter((one) => one.count)
})
function showInside(): void {
  first.value = 'inside'
  open.value = true
}
const setBrief = (brief: Brief) => emit('change', { brief })
/** Der echte Plus-Knopf öffnet das Menü; von dort geht es weiter in die Dateisuche der App. */
let through = false
function press(event: MouseEvent): void {
  if (through || !(event.target instanceof Element) || !plus.value?.contains(event.target)) return
  event.stopPropagation()
  event.preventDefault()
  first.value = undefined
  open.value = !open.value
}
function upload(): void {
  open.value = false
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
  if (event.key === 'Enter' && machine.value.enter === 'line' && event.target instanceof HTMLTextAreaElement && !event.target.dataset['field']) event.stopPropagation()
}
const starters = computed(() => place.value.starters && !props.sending && !props.entry.from && !props.entry.brief.kind && !draft.text.trim() && !draft.references.length)
/** Eine fertige Änderung verträgt sich nicht mit „Nur lesen“. Rechte ändert nur der Nutzer, darum steht der Weg daneben. */
const locked = computed(() => props.entry.brief.result === 'change' && draft.options?.profile === 'read-only' && !props.sending)
const allow = () => void (draft.options = { ...draft.options, profile: 'approval' } as Options)
const outgoing = computed(() => [draft.text.trim(), briefText(props.entry.brief, props.words.brief)].filter(Boolean).join('\n\n'))
onMounted(() => {
  plus.value = frame.value?.querySelector<HTMLButtonElement>('button.add') ?? undefined
  const actions = frame.value?.querySelector('.actions')
  const div = document.createElement('div')
  actions?.before(div)
  spot.value = div
  plus.value?.setAttribute('aria-haspopup', 'menu')
  if (props.menuOpen) window.setTimeout(() => (open.value = true), 300)
})
onBeforeUnmount(() => spot.value?.remove())
watch(
  () => props.sending,
  (now) => plus.value && ((plus.value.disabled = now), now && (open.value = false)),
  { flush: 'post' }
)
</script>

<template>
  <div class="composer" :class="{ entwurf: !started, touch: machine.touch, offen: open, ruht: !canSend && !filledFields(entry.brief).length, steht: !!draft.text }">
    <section v-if="entry.from && !started && !sending" class="herkunft" :aria-label="words.from">
      <p class="quelle">
        <span>{{ words.from }} <strong>{{ entry.from.title }}</strong></span>
      </p>
      <div class="teile">
        <label v-for="part in parts" :key="part"><input type="checkbox" :checked="entry.from.parts.includes(part)" @change="togglePart(part)" /> {{ partWords[part] }}</label>
      </div>
      <div v-if="given.length" class="text" :class="{ whole }">
        <p v-for="part in given" :key="part">{{ handover[language][part] }}</p>
      </div>
      <button v-if="given.length" type="button" class="button quiet mehr" :aria-expanded="whole" @click="whole = !whole">
        {{ whole ? words.showLess : words.showAll }}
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
    <div v-if="place.inside && counters.length" class="anfaenge">
      <button v-for="one in counters" :key="one.name" type="button" class="button zaehler" aria-haspopup="menu" @click="showInside"><component :is="one.icon" :size="14" aria-hidden="true" /> {{ one.name }} <span>· {{ one.count }}</span></button>
    </div>
    <div ref="frame" class="rahmen" @click.capture="press" @keydown.capture="keys">
      <div v-if="place.place" class="ziel">
        <Wahl :label="phone.folder" :icon="Folder" :value="entry.folder" :options="folders" :differs="entry.folder !== 'main'" :disabled="sending" @pick="emit('change', { folder: $event as DraftEntry['folder'] })" />
        <Wahl :label="words.target" :icon="Bot" :value="entry.target" :options="targets" :differs="entry.target !== 'claude:privat'" :disabled="sending" @pick="emit('change', { ...withTarget(entry, $event as TargetId), lapsed: undefined })" />
        <Wahl
          :label="words.kind"
          :icon="entry.kind === 'chat' ? MessageSquare : SquareTerminal"
          :value="entry.kind"
          :options="[{ value: 'chat', name: words.chat }, { value: 'terminal', name: words.terminal }]"
          :differs="entry.kind !== 'chat'"
          :disabled="sending"
          @pick="emit('change', { kind: $event as DraftEntry['kind'] })"
        />
        <Wahl :label="words.ticket" :icon="Ticket" :value="entry.ticket" :options="tickets" :empty="words.ticket" :differs="!!entry.ticket" :disabled="sending" @pick="emit('change', { ticket: $event })" />
        <button v-if="entry.kind === 'terminal' && !canSend && !sending && !entry.lapsed" type="button" class="button ohne" @click="emit('empty')">{{ words.startEmpty }}</button>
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
      <Teleport v-if="spot" :to="spot"><Angaben v-if="!sending" ref="details" :brief="entry.brief" :words="words" @change="setBrief" @leave="focus" /></Teleport>
      <Mehr
        v-if="open && plus"
        :anchor="plus"
        :brief="entry.brief"
        :place="place"
        :seen="around.seen"
        :words="words"
        :outgoing="outgoing"
        :touch="machine.touch"
        @change="setBrief"
        :quick="quick"
        :files="files"
        :inside="[...inside.items, ...inside.files]"
        :filled="filled"
        :first="first"
        :typed="typed"
        @files="upload"
        @file="toggleFile"
        @quick="fill"
        @compact="((open = false), emit('compact'))"
        @fork="((open = false), emit('fork'))"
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
/* Im Entwurf nennt schon die Zeile darüber den Ordner; nach dem Start nennt ihn der Composer. */
.entwurf :deep(.session-folder) {
  display: none;
}
.ziel {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 2px 4px;
  padding: 7px 8px 0;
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
/* „Was ich gerade sehe“ steht im Menü am Plus; ein zweiter Knopf dafür entfällt. */
.rahmen :deep(.glance) {
  display: none;
}
.anfaenge {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.zaehler span {
  color: var(--muted);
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
.composer:is(.touch, .ruht):not(:focus-within, .offen) {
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
  & .rahmen :deep(.actions > :not(.add, .send)),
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
  & .rahmen :deep(:is(.add, .send)) {
    width: 36px;
    height: 36px;
  }
}
.composer.touch:not(:focus-within, .offen) .rahmen :deep(.editor textarea) {
  height: 44px;
}
.composer.touch:not(:focus-within, .offen) .rahmen :deep(:is(.add, .send)) {
  width: 44px;
  height: 44px;
}
</style>
