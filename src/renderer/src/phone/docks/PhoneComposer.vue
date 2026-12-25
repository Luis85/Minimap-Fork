<script setup lang="ts">
/**
 * Das Eingabefeld der Handyseite: der Composer der App (`native-composer.css`) mit fingerbreiten Knöpfen. Steht immer am
 * unteren Rand. Enter beginnt eine neue Zeile, gesendet wird mit dem Knopf. Ohne Auswahl (`options`) bleibt es einzeilig.
 */
import { computed, onMounted, useTemplateRef } from 'vue'
import { ArrowUp, Square } from '@lucide/vue'
import { MESSAGE_LIMIT } from '../../../../shared/remote'
import { currentLocale } from '../../composables/use-i18n'
import { useRemoteText } from '../composables/use-remote-text'
import { useTapGuard } from '../composables/use-tap-guard'

/** Ab hier steht die Länge da. */
const NEAR_LIMIT = 3600

const props = defineProps<{
  label: string
  placeholder: string
  /** Ob sich absenden lässt, was gerade dasteht. */
  ready: boolean
  /** Ein Auftrag ist unterwegs: Text und Auswahl stehen fest, der Fokus bleibt. */
  locked?: boolean
  /** Was der Knopf tut, wenn er nicht „Senden“ heißt. */
  action?: string | undefined
  /** Der Knopf nennt sein Wort, statt nur den Pfeil zu zeigen. */
  labelled?: boolean
  /** Bei wenig Höhe rückt die Auswahl neben den Text, neben der Tastatur entfällt sie (`phone.css`). */
  folds?: boolean
  /** Leer und ohne Fokus steht nur eine Zeile da; Ort und Auswahl kommen mit dem Tippen. */
  rests?: boolean
  /** Ohne Sendeknopf, wo der Text einen anderen Weg nimmt. */
  silent?: boolean
  interruptible?: boolean
  focused?: boolean
}>()
const emit = defineEmits<{ send: []; interrupt: [] }>()
const slots = defineSlots<{ place?(): unknown; options?(): unknown }>()
const text = defineModel<string>({ required: true })
const t = useRemoteText()
const field = useTemplateRef('field')
const name = computed(() => props.action ?? t.value.send)
const length = computed(() => {
  if (text.value.length < NEAR_LIMIT) return undefined
  return `${text.value.length.toLocaleString(currentLocale())} / ${MESSAGE_LIMIT.toLocaleString(currentLocale())}`
})
/** Ohne Text gibt es im Lauf nur eins zu tun: „Unterbrechen“ steht dann, wo sonst „Senden“ steht. */
const stopsOnly = computed(() => !!props.interruptible && !text.value.trim())
const guarded = useTapGuard(() => stopsOnly.value)
function submit(): void {
  if (!props.ready || props.locked) return
  // Der gesperrte Knopf verlöre den Fokus an die Seite.
  if (document.activeElement?.classList.contains('send')) field.value?.focus()
  emit('send')
}
onMounted(() => {
  if (props.focused) field.value?.focus()
})
</script>

<template>
  <form
    class="phone-composer"
    :class="{ single: !slots.options && !slots.place, folds, rests }"
    @submit.prevent="submit"
  >
    <div v-if="slots.place" class="place"><slot name="place" /></div>
    <div class="editor">
      <textarea
        ref="field"
        v-model="text"
        rows="1"
        :maxlength="MESSAGE_LIMIT"
        :placeholder="placeholder"
        :aria-label="label"
        :readonly="locked"
      />
    </div>
    <div class="actions">
      <slot name="options" />
      <small v-if="length" class="length">{{ length }}</small>
      <button
        v-if="interruptible"
        type="button"
        class="button quiet interrupt"
        :aria-label="t.interruptRun"
        :title="t.interruptRun"
        :disabled="locked"
        @mousedown.prevent
        @click="guarded(() => $emit('interrupt'))"
      >
        <Square aria-hidden="true" />
      </button>
      <button
        v-if="!silent && !stopsOnly"
        class="button send primary"
        :class="{ preview: labelled }"
        :aria-label="labelled ? undefined : name"
        :title="labelled ? undefined : name"
        :disabled="!ready || locked"
        @mousedown.prevent
      >
        <template v-if="labelled">{{ name }}</template>
        <ArrowUp v-else aria-hidden="true" />
      </button>
    </div>
  </form>
</template>

<style scoped src="../../components/sessions/native-composer.css"></style>
<style scoped>
.phone-composer {
  --composer-edge: var(--line-strong);
  --composer-radius: var(--radius-xl);
  --input-gap: 4px;

  flex: 1 1 100%;
  min-width: 0;
  padding: 5px 7px;
}

/* Das Feld selbst hat keinen Fokusring; der Rahmen zeigt ihn für alle. */
.phone-composer:focus-within:has(textarea:focus) {
  border-color: var(--accent);
}

.editor {
  padding: 0 6px;
}

.editor textarea {
  min-height: 44px;
  max-height: min(8lh, 30dvh);
  padding: 10px 0;
  line-height: 1.5;
}

.actions {
  flex-wrap: nowrap;
  justify-content: flex-end;
  gap: 8px;
}

/* Ein gefülltes Quadrat im Kreis: anhalten, nicht ankreuzen. */
.actions .button.interrupt {
  width: var(--composer-target);
  background: var(--composer-control);
  border-radius: var(--radius-round);
}

.actions .button.interrupt svg {
  width: 14px;
  height: 14px;
  fill: currentcolor;
}

.actions .button.send.preview {
  font-size: var(--text-m);
}

:is(.place, .actions) :deep(svg) {
  width: 18px;
  height: 18px;
}

/* Nur Text und Knopf: eine Zeile, damit der Verlauf Platz behält. */
.single {
  display: flex;
  align-items: flex-end;
}

.single .editor {
  flex: 1;
  min-width: 0;
}

.single .actions {
  flex: none;
  margin-top: 0;
}

.place {
  display: flex;
  gap: 4px;
  min-width: 0;
}

.rests:not(:focus-within):has(textarea:placeholder-shown) {
  display: flex;
  align-items: flex-end;
}

.rests:not(:focus-within):has(textarea:placeholder-shown) .editor {
  flex: 1;
  min-width: 0;
}

.rests:not(:focus-within):has(textarea:placeholder-shown) .actions {
  flex: none;
  margin-top: 0;
}

.rests:not(:focus-within):has(textarea:placeholder-shown) :is(.place, .actions :deep(.choice)) {
  display: none;
}

.length {
  color: var(--muted);
  font-size: var(--text-s);
  font-variant-numeric: tabular-nums;
}
</style>
