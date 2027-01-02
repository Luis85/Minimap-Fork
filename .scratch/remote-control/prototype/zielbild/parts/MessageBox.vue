<script setup lang="ts">
/** Bindet das Eingabefeld an die Entwürfe und die simulierten Aktionen des Clickdummys. */
import { computed } from 'vue'
import MessageField from '../../teile/MessageField.vue'
import ScreenDock from '../../teile/ScreenDock.vue'
import { s } from '../store'

const props = defineProps<{ place: string; label: string; running?: boolean; attach?: boolean }>()
const emit = defineEmits<{ send: [text: string]; stop: [] }>()
const text = computed({
  get: () => s.drafts[props.place] ?? '',
  set: (value: string) => (s.drafts[props.place] = value)
})
function submit() {
  const sent = text.value.trim()
  if (!sent) return
  text.value = ''
  emit('send', sent)
}
</script>

<template>
  <ScreenDock class="remote">
    <slot name="above" />
    <MessageField
      v-model="text"
      :label="label"
      :running="running"
      :attach="attach"
      @send="submit"
      @interrupt="emit('stop')"
    >
      <template v-if="$slots['tools'] || $slots['beside']" #options>
        <slot name="tools" />
        <span class="flex-1" />
        <slot name="beside" />
      </template>
    </MessageField>
  </ScreenDock>
</template>

<style>
@import '../../../../../src/renderer/src/styles/tokens.css';
@import '../../../../../src/renderer/src/styles/buttons.css';
@import '../../teile/phone.css';

.remote.dock {
  --bottom-inset: 0px;
}
.remote.dock .visually-hidden {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
}
</style>
