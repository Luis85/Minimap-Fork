<script setup lang="ts">
/** Das Eingabefeld eines Chats. Nimmt der Anbieter im Lauf nichts an, bleibt der Text für danach stehen. */
import { computed } from 'vue'
import { useRemoteText } from '../composables/use-remote-text'
import PhoneComposer from './PhoneComposer.vue'

const props = defineProps<{ writable: boolean; running: boolean; interruptible: boolean; locked: boolean }>()
defineEmits<{ send: []; interrupt: [] }>()
const draft = defineModel<string>({ required: true })
const t = useRemoteText()
const ready = computed(() => props.writable && !!draft.value.trim())
</script>

<template>
  <div class="dock">
    <PhoneComposer
      v-model="draft"
      :label="t.placeholder"
      :placeholder="running ? t.followUp : t.placeholder"
      :ready="ready"
      :locked="locked"
      :interruptible="interruptible"
      @send="$emit('send')"
      @interrupt="$emit('interrupt')"
    />
  </div>
</template>
