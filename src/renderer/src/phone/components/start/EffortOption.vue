<script setup lang="ts">
/** Der Aufwand des gewählten Modells, falls es einen kennt. Bei Ollama heißt er „Denken“, wie in der App. */
import { Gauge } from '@lucide/vue'
import { computed } from 'vue'
import type { RemoteProvider } from '../../../../../shared/remote'
import { useMessages } from '../../../composables/use-i18n'
import ComposerChoice from '../composer/ComposerChoice.vue'
import type { StartChoice } from '../../start/start-choice'
import { canThink, effortWord } from '../../start/start-words'

const props = defineProps<{
  provider: RemoteProvider
  choice: StartChoice
  differs?: boolean | undefined
  field?: boolean
  disabled?: boolean
}>()
defineEmits<{ pick: [effort: string | null] }>()
const messages = useMessages()
const words = computed(() => messages.value.nativeOptions)
const thinks = computed(() => canThink(props.provider.id))
const efforts = computed(() => {
  const { efforts = [], defaultEffort } = props.provider.models.find(({ id }) => id === props.choice.model) ?? {}
  if (!efforts.length) return []
  return [...(defaultEffort ? [] : ['']), ...efforts].map((id) => ({ id, label: label(id) }))
})
const label = (id: string): string => effortWord(messages.value, props.provider.id, id)
</script>

<template>
  <ComposerChoice
    v-if="efforts.length"
    :label="thinks ? words.thinking.title : words.effort"
    :value="choice.effort ?? ''"
    :shown="thinks ? words.thinking.chip(label(choice.effort ?? '')) : label(choice.effort ?? '')"
    :differs="differs"
    :field="field"
    :disabled="disabled"
    @pick="$emit('pick', $event || null)"
  >
    <template #icon><Gauge aria-hidden="true" /></template>
    <option v-for="item in efforts" :key="item.id" :value="item.id">{{ item.label }}</option>
  </ComposerChoice>
</template>
