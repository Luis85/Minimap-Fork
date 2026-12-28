<script setup lang="ts" generic="Value extends string">
/** Ein Filter oder die Sortierung über einer Liste: nennt sich selbst, solange nichts gewählt ist, sonst die Wahl. Öffnet die Liste des Handys. */
import { ChevronDown } from '@lucide/vue'
import { computed } from 'vue'
import { useRemoteText } from '../../composables/use-remote-text'
import { selectValue } from '../../composer/select-value'

const props = defineProps<{
  label: string
  value: Value | undefined
  /** `short`: So heißt sie im Knopf, wenn der ganze Name dort zu lang ist. */
  options: { value: Value; name: string; short?: string }[]
  /** Eines gilt immer, sonst das erste: Dann gibt es kein „Alle“, und solange das erste gilt, steht nur das Zeichen da. */
  always?: boolean
  /** Auch das erste steht mit Namen da. */
  named?: boolean
  /** Schmaler, wo mehrere nebeneinander passen müssen (`ListBar.vue`). */
  tight?: boolean
}>()
const emit = defineEmits<{ pick: [value: Value | undefined] }>()
defineSlots<{ icon?(): unknown }>()
const t = useRemoteText()
const chosen = computed(() => props.options.find(({ value }) => value === props.value))
const plain = computed(() => props.always && chosen.value === props.options[0])
const pick = (event: Event): void =>
  emit('pick', props.options.find(({ value }) => value === selectValue(event))?.value)
</script>

<template>
  <span
    class="relative inline-flex h-11 flex-none items-center rounded-full font-semibold whitespace-nowrap ring ring-inset has-[select:focus-visible]:outline-2 has-[select:focus-visible]:outline-offset-1 has-[select:focus-visible]:outline-primary [&_svg]:flex-none [&_svg]:text-muted"
    :class="[
      tight ? 'gap-0.5 px-2 text-sm' : 'gap-1.5 px-4 text-[15px]',
      chosen && !plain ? 'bg-primary/10 ring-primary/50' : 'ring-accented'
    ]"
  >
    <slot name="icon" />
    <span v-if="named || !plain" aria-hidden="true">{{ chosen ? (chosen.short ?? chosen.name) : label }}</span>
    <ChevronDown :size="14" aria-hidden="true" />
    <select
      class="absolute inset-0 w-full cursor-pointer opacity-0"
      :aria-label="label"
      :value="chosen?.value ?? ''"
      @change="pick"
    >
      <option v-if="!always" value="">{{ t.all }}</option>
      <option v-for="item in options" :key="item.value" :value="item.value">{{ item.name }}</option>
    </select>
  </span>
</template>
