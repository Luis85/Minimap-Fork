<script setup lang="ts">
/** Die Berechtigungen, mit denen eine neue Session beginnt. */
import { computed } from 'vue'
import type { RemoteProvider } from '../../../../../shared/remote'
import { useMessages } from '../../../composables/use-i18n'
import AccessIcon from '../composer/AccessIcon.vue'
import ComposerChoice from '../composer/ComposerChoice.vue'
import type { StartChoice } from '../../start/start-choice'
import { accessWords } from '../../start/start-words'

const props = defineProps<{
  provider: RemoteProvider
  choice: StartChoice
  differs?: boolean | undefined
  field?: boolean
  disabled?: boolean
}>()
const emit = defineEmits<{ pick: [profile: StartChoice['profile']] }>()
const messages = useMessages()
const words = computed(() => accessWords(messages.value))

function pick(value: string): void {
  const profile = props.provider.profiles.find((item) => item === value)
  if (profile) emit('pick', profile)
}
</script>

<template>
  <ComposerChoice
    :label="messages.nativeOptions.access"
    :value="choice.profile"
    :shown="words[choice.profile]"
    :differs="differs"
    :field="field"
    :disabled="disabled"
    @pick="pick"
  >
    <template #icon><AccessIcon :profile="choice.profile" /></template>
    <option v-for="profile in provider.profiles" :key="profile" :value="profile">{{ words[profile] }}</option>
  </ComposerChoice>
</template>
