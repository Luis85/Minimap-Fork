<script setup lang="ts">
/** Der untere Rand, um einen Chat bei Änderungen an einer Datei wecken zu lassen (remote-control/124). */
import { computed, onMounted, ref, useTemplateRef } from 'vue'
import { MESSAGE_LIMIT, type RemoteView } from '../../../../../shared/remote'
import { useRemoteText } from '../../composables/use-remote-text'
import ScreenDock from '../frame/ScreenDock.vue'

const props = defineProps<{ wake: RemoteView['wake']; locked: boolean }>()
defineEmits<{ close: []; set: [on: { file: string; text: string } | undefined] }>()
const t = useRemoteText()
const file = ref(props.wake?.file ?? '')
const text = ref(props.wake?.text ?? '')
const on = computed(() => ({ file: file.value.trim(), text: text.value.trim() }))
const changed = computed(() => on.value.file !== props.wake?.file || on.value.text !== props.wake?.text)
const ready = computed(() => !!on.value.file && !!on.value.text && changed.value)
const group = useTemplateRef<{ $el: HTMLElement }>('group')
// Der Knopf, der hierher führte, ist fort; ohne das begänne die Tastatur wieder oben auf der Seite.
onMounted(() => group.value?.$el.focus({ preventScroll: true }))
</script>

<template>
  <ScreenDock ref="group" choice role="group" tabindex="-1" :aria-label="t.wake.title">
    <p v-if="wake?.halted" role="status">{{ t.wake.halted }} · {{ t.wake.reason[wake.halted] }}</p>
    <label
      ><span>{{ t.wake.file }}</span
      ><input v-model="file" type="text" autocapitalize="off" autocorrect="off" spellcheck="false" maxlength="1000"
    /></label>
    <label
      ><span>{{ t.wake.text }}</span><textarea v-model="text" rows="2" :maxlength="MESSAGE_LIMIT"></textarea>
    </label>
    <button type="button" class="button" @click="$emit('close')">{{ t.close }}</button>
    <button v-if="wake" type="button" class="button" :disabled="locked" @click="$emit('set', undefined)">
      {{ t.wake.off }}
    </button>
    <button
      v-if="!wake || changed"
      type="button"
      class="button primary"
      :disabled="locked || !ready"
      @click="$emit('set', on)"
    >
      {{ t.wake.on }}
    </button>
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
