<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { is } from 'valibot'
import { agentAvatars, agentAvatarSchema } from '../../../shared/agent-profiles/avatar'
import { paintAvatar } from './image'

const props = defineProps<{ avatar?: string | undefined }>()
const index = computed(() => agentAvatars.findIndex((item) => item === props.avatar))
const photo = computed(() => (index.value < 0 && is(agentAvatarSchema, props.avatar) ? props.avatar : undefined))
const canvas = ref<HTMLCanvasElement>()
const failed = ref<string>()
watch(canvas, async (element) => {
  const value = photo.value
  if (!element || !value) return
  const painted = await paintAvatar(element, value).catch(() => false)
  if (!painted && element === canvas.value) failed.value = value
})
watch(photo, () => {
  failed.value = undefined
})
</script>
<template>
  <span
    v-if="index >= 0"
    class="picture preset"
    :style="{ backgroundPosition: (index % 3) * 50 + '% ' + Math.floor(index / 3) * 50 + '%' }"
    aria-hidden="true"
  />
  <canvas
    v-else-if="photo && failed !== photo"
    :key="photo"
    ref="canvas"
    class="picture"
    width="160"
    height="160"
    aria-hidden="true"
  />
  <slot v-else />
</template>
<style scoped>
.picture {
  display: block;
  min-width: 0;
  min-height: 0;
  width: 100%;
  height: 100%;
  border-radius: inherit;
}
.preset {
  background: url('./agents.webp') no-repeat;
  background-size: 300% 300%;
}
</style>
