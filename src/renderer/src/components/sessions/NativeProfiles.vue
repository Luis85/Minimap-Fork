<script setup lang="ts">
import { computed } from 'vue'
import type { NativeDraft } from '../../../../shared/contract/native'
import { useMessages } from '../../composables/use-i18n'
import NativeShellPermission from './NativeShellPermission.vue'
type Profile = NativeDraft['options']['profile']
const props = defineProps<{
  profiles: Record<Profile, string>
  profile: Profile
  locked: boolean
  disabled: Record<Profile, boolean>
  hint: string | undefined
  showShell: boolean
}>()
const shell = defineModel<boolean>({ required: true })
defineEmits<{ select: [value: Profile] }>()
const messages = useMessages()
const t = computed(() => messages.value.nativeOptions)
</script>
<template>
  <p v-if="locked">{{ t.locked }}</p>
  <label v-for="(label, key) in profiles" :key="key">
    <input
      type="radio"
      name="profile"
      :checked="profile === key"
      :disabled="props.disabled[key]"
      @change="$emit('select', key)"
    />
    {{ label }}
  </label>
  <NativeShellPermission v-model="shell" :available="showShell" :locked="locked" />
  <p v-if="hint">{{ hint }}</p>
</template>
<style scoped>
p {
  margin: 0;
  overflow-wrap: anywhere;
  color: var(--muted);
  font-size: var(--text-m);
}
</style>
