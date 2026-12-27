<script setup lang="ts">
/** Ein leerer Bereich: was hier stehen würde, der erste Schritt und, wo es einen gibt, der Knopf dorthin. */
import UEmpty from '@nuxt/ui/components/Empty.vue'
import type { Component } from 'vue'

defineProps<{ icon: Component; title: string; text?: string }>()
const slots = defineSlots<{ default?(): unknown }>()
</script>

<template>
  <UEmpty class="mt-8" :icon="icon" :title="title" v-bind="text ? { description: text } : {}" variant="naked">
    <template v-if="slots.default" #actions><slot /></template>
  </UEmpty>
</template>
