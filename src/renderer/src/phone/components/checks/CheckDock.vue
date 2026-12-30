<script setup lang="ts">
/** Der untere Rand eines Checks: die Rückfrage zur Automatik, sonst starten oder seinen Inhalt prüfen, mit Agent ändern. */
import UButton from '@nuxt/ui/components/Button.vue'
import { computed } from 'vue'
import type { RemoteCheck } from '../../../../../shared/remote/checks'
import { useConnection } from '../../composables/use-connection'
import { usePhone } from '../../composables/use-phone'
import { useRemoteText } from '../../composables/use-remote-text'
import ScreenDock from '../frame/ScreenDock.vue'
import ConfirmDock from '../sessions/ConfirmDock.vue'

const props = defineProps<{ check: RemoteCheck; /** Die Rückfrage steht da. */ switching: boolean; locked: boolean }>()
defineEmits<{ switchOn: []; keep: []; run: []; review: [] }>()
const t = useRemoteText()
const { online, device } = useConnection()
const { navigation } = usePhone()
const lacking = computed(() => props.check.approval === 'missing' || props.check.approval === 'changed')
const startable = computed(() => props.check.approval === 'granted' && props.check.runs[0]?.state !== 'running')
</script>

<template>
  <ScreenDock v-if="!device.control">
    <p>{{ t.noRight }}</p>
    <UButton color="neutral" variant="outline" @click="navigation.toSettings">{{ t.toDevice }}</UButton>
  </ScreenDock>
  <ConfirmDock
    v-else-if="switching"
    :question="t.checks.switchOn"
    :action="t.checks.switchOnYes"
    :locked="locked"
    @confirm="$emit('switchOn')"
    @cancel="$emit('keep')"
  />
  <ScreenDock v-else choice>
    <UButton
      v-if="device.start"
      color="neutral"
      variant="outline"
      :disabled="!online"
      @click="navigation.talkAbout(t.checks.changeText(check.title, check.name))"
      >{{ t.checks.change }}</UButton
    >
    <UButton v-if="lacking" :disabled="locked" @click="$emit('review')">{{ t.checks.review }}</UButton>
    <UButton v-else :disabled="locked || !startable" @click="$emit('run')">{{ t.checks.run }}</UButton>
  </ScreenDock>
</template>
