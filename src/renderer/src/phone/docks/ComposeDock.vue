<script setup lang="ts">
/** Das Eingabefeld eines Chats. Nimmt der Anbieter im Lauf nichts an, bleibt der Text für danach stehen. */
import { computed } from 'vue'
import { ShieldCheck } from '@lucide/vue'
import { useMessages } from '../../composables/use-i18n'
import type { ImageInput } from '../composables/use-images'
import { useRemoteText } from '../composables/use-remote-text'
import ComposerChoice from './ComposerChoice.vue'
import PhoneComposer from './PhoneComposer.vue'

const props = defineProps<{
  writable: boolean
  running: boolean
  interruptible: boolean
  locked: boolean
  /** Ob der Chat ohne Freigaben arbeitet; ohne Angabe steht es hier nicht zur Wahl. */
  allowsAll: boolean | undefined
  images?: ImageInput | undefined
}>()
defineEmits<{ send: []; interrupt: []; 'allow-all': [on: boolean] }>()
const draft = defineModel<string>({ required: true })
const t = useRemoteText()
const messages = useMessages()
const ready = computed(() => props.writable && !!draft.value.trim())
</script>

<template>
  <div class="dock">
    <PhoneComposer
      v-model="draft"
      :label="t.placeholder"
      :placeholder="running ? (writable ? t.followUp : t.afterwards) : t.placeholder"
      :ready="ready"
      :locked="locked"
      :interruptible="interruptible"
      :images="images"
      :images-wait="running"
      rests
      @send="$emit('send')"
      @interrupt="$emit('interrupt')"
    >
      <template v-if="allowsAll !== undefined" #options>
        <ComposerChoice
          :label="messages.nativeOptions.access"
          :value="allowsAll ? 'all' : 'ask'"
          :shown="allowsAll ? messages.nativeDecision.all : messages.nativeOptions.askFirst"
          :disabled="locked"
          class="access"
          @pick="$emit('allow-all', $event === 'all')"
        >
          <template #icon><ShieldCheck aria-hidden="true" /></template>
          <option value="ask">{{ messages.nativeOptions.askFirst }}</option>
          <option value="all">{{ messages.nativeDecision.all }}</option>
        </ComposerChoice>
      </template>
    </PhoneComposer>
  </div>
</template>

<style scoped>
.access {
  margin-right: auto;
}
</style>
