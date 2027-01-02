<script setup lang="ts">
import { avatarInitials } from '../../../agent-avatars/image'
import AvatarImage from '../../../agent-avatars/AvatarImage.vue'
import { computed } from 'vue'
const props = defineProps<{ address: string; name: string; avatar?: string | undefined; small?: boolean }>()
const hue = computed(() => Array.from(props.address).reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 360, 0))
const initials = computed(() => avatarInitials(props.name))
</script>
<template>
  <span
    class="agent-portrait inline-flex shrink-0 items-center justify-center rounded-full font-semibold ring-2 ring-default"
    :class="small ? 'size-7 text-xs' : 'size-11 text-base'"
    :style="{ '--agent-hue': hue }"
    :title="name"
    aria-hidden="true"
  >
    <AvatarImage :avatar="avatar">{{ initials }}</AvatarImage>
  </span>
</template>
