<script setup lang="ts">
/**
 * Ein Blatt vom unteren Rand über der offenen Ansicht (remote-control/221), modal und immer nur eines. Es schließt mit
 * seinem Knopf, einem Tipp daneben, Esc und „Zurück“. Was darunter steht, bleibt, wie es war. Langer Inhalt rollt unter dem
 * Titel, kurzer gibt ein niedriges Blatt (230).
 */
import { onMounted, useId, useTemplateRef } from 'vue'
import AppIcon from '../../../components/ui/AppIcon.vue'
import { useRemoteText } from '../../composables/use-remote-text'
import { offerWayBack } from '../../composables/use-way-back'

defineProps<{ title: string }>()
const emit = defineEmits<{ close: [] }>()
defineSlots<{ default(): unknown }>()
const t = useRemoteText()
const id = useId()
const dialog = useTemplateRef('dialog')
const heading = useTemplateRef('heading')
/** Ein Tipp in ein Feld rückt das Blatt über die Tastatur und endet dann neben ihm; auch das Loslassen zählt nicht. */
let beganAside = false
function touch({ target }: PointerEvent): void {
  beganAside = target === dialog.value
}
function leave(): void {
  if (beganAside) emit('close')
}
offerWayBack(() => emit('close'))
onMounted(() => {
  dialog.value?.showModal()
  // Sonst bekäme der Knopf zum Schließen den Fokus samt Rahmen, und Vorleser begännen dort.
  heading.value?.focus({ preventScroll: true })
})
</script>

<template>
  <dialog
    ref="dialog"
    :aria-labelledby="id"
    @cancel.prevent="$emit('close')"
    @close="$emit('close')"
    @pointerdown="touch"
    @click.self="leave"
  >
    <div class="sheet">
      <header>
        <h2 :id="id" ref="heading" tabindex="-1">{{ title }}</h2>
        <button type="button" class="icon-button" :aria-label="t.close" @click="$emit('close')">
          <AppIcon name="close" />
        </button>
      </header>
      <div class="content"><slot /></div>
    </div>
  </dialog>
</template>

<style scoped>
/* Der ganze sichtbare Teil, auch neben der Tastatur: Ein Tipp neben das Blatt trifft ihn. */
dialog {
  position: fixed;
  inset: var(--visible-top, 0) 0 auto;
  box-sizing: border-box;
  width: 100%;
  max-width: none;
  height: var(--visible-height, 100dvh);
  max-height: none;
  margin: 0;
  padding: 0;
  /* Nicht `hidden`: Das ließe sich noch schieben, etwa wenn Safari ein Feld in Sicht rückt. */
  overflow: clip;
  color: inherit;
  background: none;
  border: 0;
}

dialog[open] {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-end;
}

dialog::backdrop {
  background: rgb(0 0 0 / 55%);
}

.sheet {
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
  width: 100%;
  max-width: 560px;
  min-height: 0;
  /* Darüber bleibt eine Fingerbreite, um daneben zu tippen. */
  max-height: calc(100% - 44px);
  padding-bottom: env(safe-area-inset-bottom);
  background: var(--surface);
  border: 1px solid var(--line);
  border-bottom: 0;
  border-radius: 20px 20px 0 0;
}

:global(:root[data-keyboard='true'] .sheet) {
  max-height: calc(100% - 8px);
  padding-bottom: 0;
}

header {
  display: flex;
  flex: none;
  align-items: center;
  justify-content: space-between;
  padding: 4px 16px 0;
}

h2 {
  margin: 0;
  font-size: var(--text-l);
  outline: none;
}

/* Das Zeichen selbst schließt mit dem Inhalt ab, nicht die Tippfläche darum. Ihr Rahmen liegt innen. */
.icon-button {
  margin-right: -12px;
}

.icon-button:focus-visible {
  outline-offset: -8px;
}

.content {
  --reading-inset: 16px;
  --bottom-inset: 0px;

  min-height: 0;
  overflow: hidden auto;
  overscroll-behavior: contain;
  touch-action: pan-y;
}

/* Am unteren Rand läuft der Inhalt aus, solange noch etwas kommt; am Ende ist das hier nur der Abstand. */
.content::after {
  position: sticky;
  bottom: 0;
  display: block;
  height: 24px;
  background: linear-gradient(transparent, var(--surface));
  content: '';
  pointer-events: none;
}

/* Es rollt nur das Blatt, nicht noch ein Teil darin. */
.content > :deep(.dock) {
  max-height: none;
  overflow: visible;
}
</style>
