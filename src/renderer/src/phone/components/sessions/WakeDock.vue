<script setup lang="ts">
/** Der untere Rand, um einen Chat bei Änderungen an einer Datei (remote-control/124) oder täglich (139) wecken zu lassen. */
import UButton from '@nuxt/ui/components/Button.vue'
import { computed, onMounted, ref, useTemplateRef } from 'vue'
import { MESSAGE_LIMIT } from '../../../../../shared/remote'
import { useRemoteText } from '../../composables/use-remote-text'
import ScreenDock from '../frame/ScreenDock.vue'

const props = defineProps<{
  /** Bei einer Datei des Projekts oder jeden Tag zu einer Uhrzeit. */
  by: 'file' | 'time'
  title: string
  /** Die Datei oder die Uhrzeit und die Nachricht, wie sie jetzt gelten. */
  wake: { when: string; text: string; halted?: 'limit' | 'run' | 'day' | 'right' | undefined } | undefined
  locked: boolean
}>()
defineEmits<{ close: []; set: [on: { when: string; text: string } | undefined] }>()
const t = useRemoteText()
const when = ref(props.wake?.when ?? '')
const text = ref(props.wake?.text ?? '')
const on = computed(() => ({ when: when.value.trim(), text: text.value.trim() }))
const changed = computed(() => on.value.when !== props.wake?.when || on.value.text !== props.wake?.text)
const ready = computed(() => !!on.value.when && !!on.value.text && changed.value)
const group = useTemplateRef<{ $el: HTMLElement }>('group')
// Der Knopf, der hierher führte, ist fort; ohne das begänne die Tastatur wieder oben auf der Seite.
onMounted(() => group.value?.$el.focus({ preventScroll: true }))
</script>

<template>
  <ScreenDock ref="group" choice role="group" tabindex="-1" :aria-label="title">
    <p v-if="wake?.halted" role="status">{{ t.wake.halted }} · {{ t.wake.reason[wake.halted] }}</p>
    <label
      ><span>{{ by === 'file' ? t.wake.file : t.wake.time }}</span
      ><input v-if="by === 'time'" v-model="when" type="time" /><input
        v-else
        v-model="when"
        type="text"
        autocapitalize="off"
        autocorrect="off"
        spellcheck="false"
        maxlength="1000"
    /></label>
    <label
      ><span>{{ t.wake.text }}</span><textarea v-model="text" rows="2" :maxlength="MESSAGE_LIMIT"></textarea>
    </label>
    <UButton color="neutral" variant="outline" @click="$emit('close')">{{ t.close }}</UButton>
    <UButton v-if="wake" color="neutral" variant="outline" :disabled="locked" @click="$emit('set', undefined)">
      {{ t.wake.off }}
    </UButton>
    <UButton v-if="!wake || changed" :disabled="locked || !ready" @click="$emit('set', on)">
      {{ t.wake.on }}
    </UButton>
  </ScreenDock>
</template>

<style scoped>
label {
  display: grid;
  flex: 1 1 100%;
  gap: 4px;
  min-width: 0;
  color: var(--muted);
  font-size: var(--text-s);
}

/* Unter 16 px vergrößert iOS beim Antippen die ganze Seite. */
input,
textarea {
  box-sizing: border-box;
  width: 100%;
  min-height: 44px;
  font-size: 16px;
}

textarea {
  resize: none;
}
</style>
