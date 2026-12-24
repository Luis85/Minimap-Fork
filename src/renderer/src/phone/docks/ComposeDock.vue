<script setup lang="ts">
/** Das Eingabefeld eines Chats. Nimmt der Anbieter im Lauf nichts an, bleibt der Text für danach stehen. */
import { computed } from 'vue'
import { useRemoteText } from '../composables/use-remote-text'

const props = defineProps<{ writable: boolean; running: boolean; locked: boolean }>()
defineEmits<{ send: [] }>()
const draft = defineModel<string>({ required: true })
const t = useRemoteText()
const ready = computed(() => props.writable && !props.locked && !!draft.value.trim())
</script>

<template>
  <form class="dock" @submit.prevent="ready && $emit('send')">
    <textarea
      v-model="draft"
      rows="1"
      maxlength="4000"
      :placeholder="running ? t.followUp : t.placeholder"
      :aria-label="t.placeholder"
      :readonly="locked"
    />
    <button class="button primary" :disabled="!ready">{{ t.send }}</button>
  </form>
</template>
