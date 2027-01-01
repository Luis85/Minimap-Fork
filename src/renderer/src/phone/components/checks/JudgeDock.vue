<script setup lang="ts">
/** Das Urteil über eine Sichtprüfung (checks/16): eine Notiz, wenn man mag, und eine Rückfrage, denn es steht danach fest. */
import UButton from '@nuxt/ui/components/Button.vue'
import { ref } from 'vue'
import type { CheckVerdict } from '../../../../../shared/remote/checks'
import { useRemoteText } from '../../composables/use-remote-text'
import ScreenDock from '../frame/ScreenDock.vue'
import ConfirmDock from '../sessions/ConfirmDock.vue'

const props = defineProps<{ run: string; locked: boolean }>()
const emit = defineEmits<{ judge: [verdict: CheckVerdict] }>()
const t = useRemoteText()
const note = ref('')
const choice = ref<boolean>()

function confirm(): void {
  if (choice.value === undefined) return
  const written = note.value.trim()
  emit('judge', { run: props.run, passed: choice.value, ...(written && { note: written }) })
  choice.value = undefined
}
</script>

<template>
  <ConfirmDock
    v-if="choice !== undefined"
    :question="t.checks.judge.ask(choice)"
    :action="choice ? t.checks.judge.passed : t.checks.judge.failed"
    :locked="locked"
    @confirm="confirm"
    @cancel="choice = undefined"
  />
  <ScreenDock v-else choice>
    <label><span>{{ t.checks.judge.note }}</span><textarea v-model="note" rows="2" maxlength="2000"></textarea></label>
    <UButton class="flex-1" color="neutral" variant="outline" :disabled="locked" @click="choice = false">{{
      t.checks.judge.failed
    }}</UButton>
    <UButton class="flex-1" :disabled="locked" @click="choice = true">{{ t.checks.judge.passed }}</UButton>
  </ScreenDock>
</template>

<style scoped>
label {
  display: grid;
  flex: 1 1 100%;
  gap: 4px;
  min-width: 0;
  color: var(--muted);
  font-size: var(--text-s);
}

/* Unter 16 px vergrößert iOS beim Antippen die ganze Seite. */
textarea {
  box-sizing: border-box;
  width: 100%;
  min-height: 44px;
  font-size: 16px;
  resize: none;
}
</style>
