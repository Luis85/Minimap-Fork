<script setup lang="ts">
/**
 * Ein Blatt vom unteren Rand über der offenen Ansicht (remote-control/221), modal und immer nur eines. Es schließt mit
 * seinem Knopf, einem Tipp daneben, Esc und „Zurück“. Was darunter steht, bleibt, wie es war.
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
offerWayBack(() => emit('close'))
onMounted(() => dialog.value?.showModal())
</script>

<template>
  <dialog
    ref="dialog"
    :aria-labelledby="id"
    @cancel.prevent="$emit('close')"
    @close="$emit('close')"
    @click.self="$emit('close')"
  >
    <div class="sheet">
      <header>
        <h2 :id="id">{{ title }}</h2>
        <button type="button" class="icon-button" :aria-label="t.close" @click="$emit('close')">
          <AppIcon name="close" />
        </button>
      </header>
      <slot />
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
  overflow: hidden;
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
  max-height: 88%;
  padding-bottom: env(safe-area-inset-bottom);
  background: var(--surface);
  border: 1px solid var(--line);
  border-bottom: 0;
  border-radius: 20px 20px 0 0;
}

header {
  display: flex;
  flex: none;
  align-items: center;
  justify-content: space-between;
  padding: 4px 6px 0 16px;
}

h2 {
  margin: 0;
  font-size: var(--text-l);
}
</style>
