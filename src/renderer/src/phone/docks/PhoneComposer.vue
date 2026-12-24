<script setup lang="ts">
/**
 * Das Eingabefeld der Handyseite: der Composer der App (`native-composer.css`) mit fingerbreiten Knöpfen. Steht immer am
 * unteren Rand. Enter beginnt eine neue Zeile, gesendet wird mit dem Knopf. Ohne Auswahl (`options`) bleibt es einzeilig.
 */
import { computed, onMounted, useTemplateRef } from 'vue'
import { ArrowUp, Square } from '@lucide/vue'
import { currentLocale } from '../../composables/use-i18n'
import { useRemoteText } from '../composables/use-remote-text'

/** So viel nimmt der Rechner an (`remoteCommand`); ab der zweiten Zahl steht die Länge da. */
const LIMIT = 4000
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
  return `${text.value.length.toLocaleString(currentLocale())} / ${LIMIT.toLocaleString(currentLocale())}`
})
function submit(): void {
  if (props.ready && !props.locked) emit('send')
}
onMounted(() => {
  if (props.focused) field.value?.focus()
})
</script>

<template>
  <form class="phone-composer" :class="{ single: !slots.options && !slots.place }" @submit.prevent="submit">
    <div v-if="slots.place" class="place"><slot name="place" /></div>
    <div class="editor">
      <textarea
        ref="field"
        v-model="text"
        rows="1"
        :maxlength="LIMIT"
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
        @click="$emit('interrupt')"
      >
        <Square aria-hidden="true" />
      </button>
      <button v-if="!silent" class="button send primary" :aria-label="name" :title="name" :disabled="!ready || locked">
        <ArrowUp aria-hidden="true" />
      </button>
    </div>
  </form>
</template>

<style scoped src="../../components/sessions/native-composer.css"></style>
<style scoped>
.phone-composer {
  --composer-edge: var(--line-strong);
  --input-gap: 4px;

  flex: 1 1 100%;
  min-width: 0;
  padding: 4px 6px;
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
  border-bottom: 1px solid var(--line);
}

.length {
  color: var(--muted);
  font-size: var(--text-s);
  font-variant-numeric: tabular-nums;
}
</style>
