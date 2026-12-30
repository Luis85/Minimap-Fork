<script setup lang="ts">
import { computed } from 'vue'
const props = defineProps<{ address: string; name: string; small?: boolean }>()
const hue = computed(() => Array.from(props.address).reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 360, 0))
const initials = computed(() =>
  props.name
    .split(/\s+/u)
    .slice(0, 2)
    .map((word) => Array.from(word)[0])
    .join('')
    .toUpperCase()
)
</script>
<template>
  <span
    class="inline-flex shrink-0 items-center justify-center rounded-full font-semibold ring-2 ring-default"
    :class="small ? 'size-7 text-xs' : 'size-11 text-base'"
    :style="{ backgroundColor: 'hsl(' + hue + ' 55% 83%)', color: 'hsl(' + hue + ' 56% 20%)' }"
    :title="name"
    aria-hidden="true"
    >{{ initials }}</span
  >
</template>
