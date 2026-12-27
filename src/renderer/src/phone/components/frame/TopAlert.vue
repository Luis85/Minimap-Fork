<script setup lang="ts">
/** Ein Hinweis zur ganzen Seite, über allem: getrennt, neue Fassung. Er lässt sich schließen; was zu tun ist, steht daneben. */
import UAlert from '@nuxt/ui/components/Alert.vue'
import type { Component } from 'vue'
import { useRemoteText } from '../../composables/use-remote-text'

defineProps<{ title: string; text?: string | undefined; icon: Component; color: 'warning' | 'primary' }>()
defineEmits<{ close: [] }>()
const slots = defineSlots<{ default?(): unknown }>()
const t = useRemoteText()
</script>

<template>
  <div class="flex-none px-2 pt-2">
    <UAlert
      :color="color"
      variant="subtle"
      :icon="icon"
      :title="title"
      v-bind="text ? { description: text } : {}"
      orientation="horizontal"
      :close="{ 'aria-label': t.close, square: true, variant: 'ghost' }"
      :ui="{ root: 'box-border py-1 pr-1 pl-3', description: 'mt-0', actions: 'flex-nowrap gap-0', close: 'size-11' }"
      @update:open="$emit('close')"
    >
      <template v-if="slots.default" #actions><slot /></template>
    </UAlert>
  </div>
</template>
