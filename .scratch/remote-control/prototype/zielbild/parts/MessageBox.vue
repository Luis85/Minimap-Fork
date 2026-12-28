<script setup lang="ts">
/** Bindet den Composer der Handyseite an die Entwürfe und die simulierten Aktionen des Clickdummys. */
import { computed } from 'vue'
import PhoneComposer from '../../../../../src/renderer/src/phone/components/composer/PhoneComposer.vue'
import ScreenDock from '../../../../../src/renderer/src/phone/components/frame/ScreenDock.vue'
import { useImages } from '../../../../../src/renderer/src/phone/composables/use-images'
import AttachmentMenu from './AttachmentMenu.vue'
import TargetChoice from './TargetChoice.vue'
import { s, say } from '../store'
import './message-box.css'

const props = defineProps<{
  place: string
  label: string
  running?: boolean
  selectTarget?: boolean
  wait?: boolean
  attach?: boolean
  keep?: boolean
  blocked?: string | undefined
  access?: string | undefined
}>()
const emit = defineEmits<{ send: [text: string]; stop: [] }>()
const images = useImages(() => props.place, () => true)
const text = computed({
  get: () => s.drafts[props.place] ?? '',
  set: (value: string) => (s.drafts[props.place] = value)
})
function submit() {
  if (props.blocked) return say(props.blocked)
  if (s.is.offline && !s.chats.some((chat) => chat.id === props.place)) return say('Getrennt. Dein Text bleibt stehen.')
  if (props.keep || !props.attach) {
    const value = text.value.trim()
    if (!value) return
    if (!props.keep) text.value = ''
    return emit('send', value)
  }
  const sent = text.value.trim()
  if (!sent) return
  text.value = ''
  images.clear(props.place)
  emit('send', sent)
}
</script>

<template>
  <ScreenDock class="remote">
    <slot name="above" />
    <PhoneComposer
      v-model="text"
      :rests="!$slots['tools']"
      :images-wait="wait"
      :label="label"
      :placeholder="label"
      :ready="!!text.trim() && !blocked"
      :interruptible="!!running"
      :images="attach ? images : undefined"
      @send="submit"
      @interrupt="emit('stop')"
    >
      <template #options>
        <AttachmentMenu v-if="'clear' in images" :images="attach ? images : undefined" />
        <span v-if="access" class="choice text-sm text-muted">{{ access }}</span>
        <TargetChoice v-if="selectTarget" :label="label" compact />
        <slot name="tools" />
        <span class="grow-spacer" />
        <slot name="beside" />
      </template>
    </PhoneComposer>
  </ScreenDock>
</template>
