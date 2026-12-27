<script setup lang="ts">
/** Bindet den Composer der Handyseite an die Entwürfe und die simulierten Aktionen des Clickdummys. */
import { computed } from 'vue'
import PhoneComposer from '../../../../../src/renderer/src/phone/components/composer/PhoneComposer.vue'
import ScreenDock from '../../../../../src/renderer/src/phone/components/frame/ScreenDock.vue'
import { useImages } from '../../../../../src/renderer/src/phone/composables/use-images'
import AttachmentMenu from './AttachmentMenu.vue'
import { s, say } from '../store'

const props = defineProps<{
  place: string
  label: string
  running?: boolean
  attach?: boolean
  keep?: boolean
  access?: string | undefined
}>()
const emit = defineEmits<{ send: [text: string]; stop: [] }>()
const images = useImages(
  () => props.place,
  () => true
)
const text = computed({
  get: () => s.drafts[props.place] ?? '',
  set: (value: string) => (s.drafts[props.place] = value)
})
function submit() {
  const sent = text.value.trim()
  if (!sent) return
  if (s.is.offline && !s.chats.some((chat) => chat.id === props.place)) return say('Getrennt. Dein Text bleibt stehen.')
  if (!props.keep) text.value = ''
  if (props.attach && !props.keep) images.clear(props.place)
  emit('send', sent)
}
</script>

<template>
  <ScreenDock class="remote">
    <slot name="above" />
    <PhoneComposer
      v-model="text"
      :rests="!$slots['tools']"
      :label="label"
      :placeholder="label"
      :ready="!!text.trim()"
      :interruptible="!!running"
      :images="attach ? images : undefined"
      @send="submit"
      @interrupt="emit('stop')"
    >
      <template #options>
        <AttachmentMenu :images="attach ? images : undefined" />
        <span v-if="access" class="choice text-sm text-muted">{{ access }}</span>
        <slot name="tools" />
        <span class="grow-spacer" />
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
/* Fassung a: nur die Darstellung im Prototyp ändert sich. Das alte Plus weicht dem Menü im Slot. */
.remote.dock .phone-composer .actions > .add {
  display: none;
}
.remote.dock {
  --reading-inset: 16px;
  --composer-target: 44px;
  transition: padding-inline 160ms ease;
}
.remote.dock:has(:focus-within, textarea:not(:placeholder-shown), .images) {
  --reading-inset: 8px;
}
.remote.dock form.phone-composer,
.remote.dock form.phone-composer:focus-within:has(textarea:focus) {
  border: 1px solid var(--ui-border-accented);
  border-radius: 26px;
  background: var(--ui-bg-elevated);
}
.remote.dock form.phone-composer textarea {
  font-size: 16px;
}
.remote.dock form.phone-composer :focus-visible {
  outline: 2px solid var(--ui-primary);
  outline-offset: -2px;
  border-radius: 12px;
}
.remote.dock form.phone-composer .actions {
  gap: 4px;
  flex-wrap: wrap;
}
.remote.dock .actions > :is(.attach-button, .button, .create-pull) {
  display: grid;
  place-items: center;
  flex: none;
  width: 44px;
  height: 44px;
  min-height: 44px;
  padding: 0;
  border-radius: 50%;
  border: 4px solid var(--ui-bg-elevated);
  background: var(--ui-bg-accented);
  color: var(--ui-text);
}
.remote.dock .actions > .send:enabled {
  background: var(--ui-primary);
  color: var(--ui-text-inverted);
}
.remote.dock .grow-spacer {
  flex: 1;
}
.remote.dock .rests:not(:focus-within):has(textarea:placeholder-shown) .grow-spacer {
  display: none;
}
.remote.dock .rests:not(:focus-within):has(textarea:placeholder-shown) .attach-button {
  order: -1;
}
.remote.dock > :not(.phone-composer) {
  width: 100%;
}
</style>
