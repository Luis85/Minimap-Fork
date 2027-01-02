<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { avatarLabels } from '../../../shared/i18n/agent-avatars'
import { agentAvatars } from '../../../shared/agent-profiles/avatar'
import AvatarImage from './AvatarImage.vue'
import { avatarInitials, makeAvatar, types } from './image'

const props = defineProps<{
  name: string
  symbol?: string | undefined
  avatar?: string | undefined
  language: 'de' | 'en'
  disabled?: boolean
}>()
const emit = defineEmits<{ change: [value: string | undefined]; busy: [value: boolean] }>()
const words = computed(() => avatarLabels[props.language])
const initials = computed(() => avatarInitials(props.name))
const input = ref<HTMLInputElement>()
const busy = ref(false)
watch(busy, (value) => emit('busy', value), { flush: 'sync' })
const failed = ref(false)
let request = 0
function reset() {
  request++
  busy.value = failed.value = false
}
watch(() => [props.avatar, props.disabled], reset)
onBeforeUnmount(reset)
function choose(value?: string) {
  if (props.disabled) return
  reset()
  emit('change', value)
}
async function upload() {
  const field = input.value
  const file = field?.files?.[0]
  if (!file || !field || props.disabled) return
  field.value = ''
  const ticket = ++request
  busy.value = true
  failed.value = false
  const value = await makeAvatar(file).catch(() => undefined)
  if (ticket !== request) return
  busy.value = false
  if (value) choose(value)
  else failed.value = true
}
</script>
<template>
  <fieldset class="avatar-choice" :disabled="disabled">
    <legend>{{ words.label }}</legend>
    <div class="avatar-controls">
      <span class="avatar-preview" aria-hidden="true"
        ><AvatarImage :avatar="avatar">{{ symbol ?? initials }}</AvatarImage></span
      >
      <button type="button" class="upload" :disabled="busy" @click="input?.click()">
        {{ busy ? words.busy : words.choose }}
      </button>
      <input ref="input" type="file" hidden :accept="types.join(',')" @change="upload" />
    </div>
    <div class="avatar-options">
      <button
        type="button"
        :aria-pressed="!avatar && !symbol"
        :aria-label="words.initial"
        :title="words.initial"
        @click="choose()"
      >
        {{ initials }}
      </button>
      <button
        v-for="item in agentAvatars"
        :key="item"
        type="button"
        :aria-pressed="avatar === item"
        :aria-label="item[0]!.toUpperCase() + item.slice(1)"
        :title="item[0]!.toUpperCase() + item.slice(1)"
        @click="choose(item)"
      >
        <AvatarImage :avatar="item" />
      </button>
    </div>
    <small>{{ words.hint }}</small>
    <small v-if="failed" role="alert">{{ words.failed }}</small>
  </fieldset>
</template>
<style scoped>
.avatar-choice {
  border: 0;
  margin: 0;
  padding: 0;
  min-width: 0;
  display: grid;
  gap: 0.65rem;
}
.avatar-choice legend {
  padding: 0 0 0.45rem;
  font-weight: 600;
}
.avatar-controls,
.avatar-options {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.625rem;
}
.avatar-options {
  max-width: 15.625rem;
}
.avatar-choice {
  container-type: inline-size;
}
@container (min-width: 29rem) {
  .avatar-options {
    max-width: none;
    gap: 0.3rem;
  }
}
.avatar-controls input[hidden] {
  display: none;
}
.avatar-choice button {
  cursor: pointer;
  color: inherit;
  font: inherit;
}
.avatar-choice button:disabled {
  cursor: default;
}
.avatar-preview,
.avatar-options button {
  display: grid;
  place-items: center;
  background: color-mix(in srgb, currentColor 10%, transparent);
  border-radius: 50%;
  font-weight: 600;
}
.avatar-preview {
  width: 3.75rem;
  height: 3.75rem;
  font-size: 1.125rem;
}
.avatar-options button {
  width: 2.625rem;
  height: 2.625rem;
  padding: 0;
  border: 0;
  overflow: hidden;
}
.avatar-options button[aria-pressed='true'] {
  outline: 2px solid currentColor;
  outline-offset: 2px;
}
.avatar-choice button:focus-visible {
  outline: 3px solid var(--accent, var(--ui-primary, currentColor));
  outline-offset: 3px;
}
.upload {
  border: 1px solid color-mix(in srgb, currentColor 30%, transparent);
  background: transparent;
  border-radius: 0.5rem;
  padding: 0.5rem 0.75rem;
}
.avatar-choice small {
  font-size: 0.8125rem;
  line-height: 1.4;
  opacity: 0.8;
}
.avatar-choice [role='alert'] {
  opacity: 1;
  font-weight: 600;
}
</style>
