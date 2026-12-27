<script setup lang="ts">
/** Bindet den Composer der Handyseite an die Entwürfe und die simulierten Aktionen des Clickdummys. */
import { computed } from 'vue'
import PhoneComposer from '../../../../../src/renderer/src/phone/components/composer/PhoneComposer.vue'
import ScreenDock from '../../../../../src/renderer/src/phone/components/frame/ScreenDock.vue'
import { useImages } from '../../../../../src/renderer/src/phone/composables/use-images'
import { s } from '../store'

const props = defineProps<{ place: string; label: string; running?: boolean; attach?: boolean }>()
const emit = defineEmits<{ send: [text: string]; stop: [] }>()
const images = useImages(
  () => props.place,
  () => true,
  () => false,
  () => undefined
)
const text = computed({
  get: () => s.drafts[props.place] ?? '',
  set: (value: string) => (s.drafts[props.place] = value)
})
function submit() {
  const sent = text.value.trim()
  if (!sent) return
  text.value = ''
  void images.handOver(() => Promise.resolve(true))
  emit('send', sent)
}
</script>

<template>
  <ScreenDock class="remote">
    <slot name="above" />
    <PhoneComposer
      v-model="text"
      :label="label"
      :placeholder="label"
      :ready="!!text.trim()"
      :interruptible="!!running"
      :images="attach ? images : undefined"
      @send="submit"
      @interrupt="emit('stop')"
    >
      <template v-if="$slots['tools'] || $slots['beside']" #options>
        <slot name="tools" />
        <span class="flex-1" />
        <slot name="beside" />
      </template>
    </PhoneComposer>
  </ScreenDock>
</template>

<style>
@import '../../../../../src/renderer/src/styles/tokens.css';
@import '../../../../../src/renderer/src/styles/buttons.css';
@import '../../../../../src/renderer/src/phone/phone.css';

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
