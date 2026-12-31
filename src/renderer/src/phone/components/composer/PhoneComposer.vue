<script setup lang="ts">
/**
 * Das Eingabefeld der Handyseite, überall dasselbe (remote-control/231): in Ruhe eine Kapsel mit einer Zeile, beim
 * Schreiben ein breiterer Kasten mit Ort und Auswahl. Der Knopf zum Anhängen steht immer ganz links, daneben der Weg
 * zwischen Chat und Mindmap (`way`). Enter beginnt eine
 * neue Zeile, gesendet wird mit dem Knopf ganz rechts, danach geht die Bildschirmtastatur zu; im Lauf steht dort
 * „Unterbrechen“, bis jemand im Feld etwas schreibt. Ohne Auswahl (`options`) bleibt es einzeilig.
 */
import { composerField, recipientMenu } from '../../composer/recipient-menu'
import { inject, provide, computed, nextTick, onMounted, ref, useTemplateRef, watch } from 'vue'
import { Plus } from '@lucide/vue'
import { MESSAGE_LIMIT } from '../../../../../shared/remote'
import { currentLocale } from '../../../composables/use-i18n'
import { useRemoteText } from '../../composables/use-remote-text'
import { useImageNote } from '../../composables/use-image-note'
import { useAttach } from '../../composables/use-attach'
import { useFittingWords } from '../../composables/use-fitting-words'
import { useGrowth } from '../../composables/use-growth'
import type { ImageInput } from '../../composables/use-images'
import { useReading } from '../../composables/use-reading'
import { useTapGuard } from '../../composables/use-tap-guard'
import AttachMenu from './AttachMenu.vue'
import ComposerImages from './ComposerImages.vue'
import GoButton from './GoButton.vue'
import MentionSheet from '../mentions/MentionSheet.vue'

/** Ab hier steht die Länge da. */
const NEAR_LIMIT = 3600

const props = defineProps<{
  label: string
  placeholder: string
  /** Ob sich absenden lässt, was gerade dasteht. */
  ready: boolean
  /** Ein Auftrag ist unterwegs: Text und Auswahl stehen fest. */
  locked?: boolean
  /** Der Chat lädt noch oder ist nicht bereit: Statt „Senden“ dreht sich das Ladezeichen. */
  waits?: boolean
  /** Was der Knopf tut, wenn er nicht „Senden“ heißt. */
  action?: string | undefined
  /** Der Knopf nennt sein Wort, statt nur den Pfeil zu zeigen. */
  labelled?: boolean
  /** Ohne Sendeknopf, wo der Text einen anderen Weg nimmt. */
  silent?: boolean
  /** Ein Lauf lässt sich anhalten. */
  interruptible?: boolean
  focused?: boolean
  /** Bilder und Dateien an dieser Nachricht; ohne nimmt das Feld nur Text. */
  images?: ImageInput | undefined
  /** Anhänge warten hier, bis der laufende Auftrag fertig ist. */
  imagesWait?: boolean
}>()
const emit = defineEmits<{ send: []; interrupt: [] }>()
/** `way`: der Weg zwischen Chat und Mindmap, direkt vor „Senden“. */
const slots = defineSlots<{ toolbar?(): unknown; way?(): unknown; place?(): unknown; options?(): unknown }>()
const text = defineModel<string>({ required: true })
const t = useRemoteText()
const destination = inject(composerField, null)
const field = useTemplateRef('field')
const box = useTemplateRef('box')
const line = useTemplateRef('line')
const picker = useTemplateRef('picker')
const read = useReading()
/** Das Menü am Plus steht offen, an diesem Knopf; `focuses`: mit der Tastatur geöffnet. */
const menu = ref<{ anchor: HTMLElement; focuses: boolean }>()
/** Der Fokus steht im Feld oder auf einem seiner Knöpfe. */
const active = ref(false)
/** Jemand kam mit der Tab-Taste ins Feld: Dann steht der Fokus deutlich da. */
const tabbed = ref(false)
const attach = useAttach(
  () => props.images,
  () => !!props.locked,
  field,
  text
)
const { refusal, reason, picks, pastes, receive } = attach
const { problem, note, spoken } = useImageNote(
  () => props.images,
  () => !!props.imagesWait,
  () => refusal.value
)
const attached = computed(() => !!(props.images?.count || props.images?.mentions.list.length))
/** „Unterbrechen“ und „Senden“ teilen sich einen Platz: Im Lauf geht Senden vor, solange jemand hier schreibt. */
const stops = computed(() => !!props.interruptible && !(active.value && text.value.trim()))
/** Was am gemeinsamen Platz eben erst erschien, nimmt noch nichts an. „Senden“ nach dem Tippen gilt sofort. */
const fresh = useTapGuard(() => stops.value)
const ended = ref(false)
watch(stops, (now) => (ended.value = !now && !props.interruptible), { flush: 'sync' })
const ready = computed(() => {
  if (!props.ready || props.locked || (ended.value && fresh.value)) return false
  return !props.images?.blocked && !(props.imagesWait && attached.value)
})
const waiting = computed(() => !!(props.waits || props.locked))
const choosing = ref(false)
provide(recipientMenu, choosing)
const open = computed(() => active.value || choosing.value || !!menu.value)
useGrowth(box, line, () => open.value)
useFittingWords(box)
const hint = computed(() => (attached.value ? t.value.images.ask : props.placeholder))
const name = computed(() => props.action ?? t.value.send)
const length = computed(() => {
  if (text.value.length < NEAR_LIMIT) return undefined
  return `${text.value.length.toLocaleString(currentLocale())} / ${MESSAGE_LIMIT.toLocaleString(currentLocale())}`
})
function left({ currentTarget, relatedTarget }: FocusEvent): void {
  tabbed.value = false
  active.value = currentTarget instanceof Node && relatedTarget instanceof Node && currentTarget.contains(relatedTarget)
}
function submit(): void {
  if (!ready.value) return
  // Der gesperrte Knopf verlöre den Fokus an die Seite.
  if (document.activeElement?.classList.contains('send')) field.value?.focus()
  menu.value = undefined
  emit('send')
  read()
}
function toggleMenu({ currentTarget, detail }: MouseEvent): void {
  const anchor = currentTarget instanceof HTMLElement && !menu.value ? currentTarget : undefined
  menu.value = anchor && { anchor, focuses: detail === 0 && document.activeElement !== field.value }
}
/** Wer im Menü war, steht danach wieder am Plus. */
function closeMenu(): void {
  const { anchor, focuses } = menu.value ?? {}
  menu.value = undefined
  if (focuses) anchor?.focus()
}
function pasteNow(): void {
  closeMenu()
  void attach.paste()
}
function pickNow(): void {
  closeMenu()
  picker.value?.click()
}
/** Das Suchblatt für Einträge aus Minimap steht offen. */
const finding = ref(false)
async function find(on: boolean): Promise<void> {
  closeMenu()
  finding.value = on
  // Solange das Blatt offen steht, nimmt das Feld keinen Fokus.
  await nextTick()
  if (!on) field.value?.focus()
}
/** Ein Knopf nimmt dem Text den Fokus nicht: Sonst ginge die Tastatur zu. */
function keepFocus(event: MouseEvent): void {
  if (event.target instanceof Element && !event.target.closest('textarea, select, input')) event.preventDefault()
}
onMounted(() => {
  if (destination) destination.value = field.value
  if (props.focused) field.value?.focus()
})
</script>

<template>
  <form
    ref="box"
    class="phone-composer"
    :class="{ open, single: !slots.options && !slots.place, tabbed }"
    @submit.prevent="submit"
    @mousedown="keepFocus"
    @focusin="active = true"
    @focusout="left"
    @keydown.esc="closeMenu"
    @paste="receive"
    @dragover.prevent
    @drop="receive"
  >
    <ComposerImages
      v-if="images"
      :images="images"
      :locked="!!locked"
      :note="note"
      :problem="!!problem"
      @emptied="field?.focus()"
    />
    <p v-else-if="note" class="refused">{{ note }}</p>
    <!-- Immer da: Was erst mit seinem Text entsteht, lesen Screenreader oft nicht vor. -->
    <span class="visually-hidden" role="status">{{ spoken }}</span>
    <div v-if="slots.toolbar" v-show="open" class="composer-toolbar"><slot name="toolbar" /></div>
    <div v-if="slots.place" class="place"><slot name="place" /></div>
    <div ref="line" class="editor">
      <textarea
        ref="field"
        v-model="text"
        rows="1"
        :maxlength="MESSAGE_LIMIT"
        :placeholder="hint"
        :aria-label="label"
        :readonly="locked"
        @keyup.tab="tabbed = true"
        @pointerdown="tabbed = false"
      />
    </div>
    <button
      type="button"
      class="round add"
      :aria-label="t.images.add"
      aria-haspopup="menu"
      :aria-expanded="!!menu"
      :disabled="locked"
      @click="toggleMenu"
    >
      <Plus aria-hidden="true" />
    </button>
    <AttachMenu
      v-if="menu"
      :anchor="menu.anchor"
      :focuses="menu.focuses"
      :pastes="pastes"
      :picks="picks"
      :finds="!!images?.mentions.scope"
      :sees="!!images?.mentions.sees"
      :reason="reason"
      @paste="pasteNow"
      @pick="pickNow"
      @find="find(true)"
      @see="(closeMenu(), images?.mentions.see?.())"
      @close="closeMenu"
    />
    <MentionSheet
      v-if="finding && images?.mentions.scope"
      :mentions="images.mentions"
      :scope="images.mentions.scope"
      @close="find(false)"
    />
    <input v-if="images" ref="picker" type="file" multiple hidden @change="attach.pick" />
    <div v-if="slots.options || length" class="options">
      <slot name="options" />
      <small v-if="length" class="length">{{ length }}</small>
    </div>
    <div v-if="slots.way" class="beside"><slot name="way" /></div>
    <GoButton
      :stops="stops"
      :silent="silent"
      :labelled="labelled"
      :name="name"
      :ready="ready"
      :locked="!!locked"
      :waits="waiting"
      :fresh="fresh"
      @interrupt="$emit('interrupt')"
    />
  </form>
</template>

<style scoped src="./composer-buttons.css"></style>
<style scoped>
/* In Ruhe eine Kapsel, 16 px vom Rand; der untere Rand der Ansicht (`ScreenDock.vue`) gibt davon 12. */
.phone-composer {
  --composer-control: var(--line);

  display: grid;
  flex: 1 1 100%;
  grid-template:
    'notes notes notes notes notes' auto
    'toolbar toolbar toolbar toolbar toolbar' auto
    'add text options beside go' auto / auto minmax(0, 1fr) auto auto auto;
  align-content: end;
  align-items: end;
  box-sizing: border-box;
  min-width: 0;
  margin-inline: 4px;
  padding: 5px;
  overflow: clip;
  background: var(--composer-background);
  border: 1px solid var(--line);
  border-radius: 28px;
  isolation: isolate;
}

/* Beim Schreiben ein Kasten, 8 px vom Rand: Der Text bekommt die ganze Breite. */
.open {
  margin-inline: -4px;
}

.open:not(.single) {
  grid-template:
    'notes notes notes notes notes' auto
    'toolbar toolbar toolbar toolbar toolbar' auto
    'place place place place place' auto
    'text text text text text' auto
    'add options options beside go' auto / auto minmax(0, 1fr) auto auto auto;
}

/* Beim Tippen genügt die Schreibmarke; wer mit der Tab-Taste kommt, sieht das Feld deutlich. */
.tabbed {
  border-color: var(--accent);
  box-shadow: 0 0 0 1px var(--accent);
}

.phone-composer > :is(.images, .refused) {
  grid-area: notes;
}

.composer-toolbar {
  display: flex;
  grid-area: toolbar;
  align-items: center;
  gap: 4px;
  min-width: 0;
  padding-inline: 4px;
}
.place {
  display: flex;
  grid-area: place;
  gap: 4px;
  min-width: 0;
}

.phone-composer:not(.open) :is(.place, .options :deep(.choice)) {
  display: none;
}

.editor {
  grid-area: text;
  min-width: 0;
  padding: 0 6px;
}

.open:not(.single) .editor {
  padding-inline: 10px;
}

textarea {
  display: block;
  box-sizing: border-box;
  width: 100%;
  min-height: 44px;
  max-height: min(8lh, 30dvh);
  padding: 10px 0;
  overflow-y: auto;
  color: var(--text);
  font: inherit;
  line-height: 1.5;
  white-space: pre-wrap;
  overflow-wrap: break-word;
  resize: none;
  background: none;
  border: 0;
  outline: none;
  box-shadow: none;
  field-sizing: content;
}

/* Eine Zeile bleibt eine, auch auf dem schmalsten Handy. */
.phone-composer:not(.open) textarea {
  max-height: 44px;
  overflow: hidden;
}

textarea::placeholder {
  overflow: hidden;
  color: var(--composer-label);
  text-overflow: ellipsis;
  white-space: nowrap;
  opacity: 1;
}

.add {
  grid-area: add;
}

.beside {
  grid-area: beside;
}

.go {
  grid-area: go;
}

.options {
  display: flex;
  grid-area: options;
  gap: 2px;
  align-items: center;
  min-width: 0;
}

.refused {
  margin: 0;
  padding: 6px 8px 0;
  color: var(--amber);
  font-size: var(--text-m);
  font-weight: 600;
}

.length {
  margin-left: auto;
  color: var(--muted);
  font-size: var(--text-s);
  font-variant-numeric: tabular-nums;
}
</style>
