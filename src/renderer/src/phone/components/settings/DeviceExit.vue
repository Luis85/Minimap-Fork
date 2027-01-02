<script setup lang="ts">
/** Die Seite auf dem Homescreen ablegen und dieses Gerät abmelden. */
import { nextTick, ref, useTemplateRef } from 'vue'
import UButton from '@nuxt/ui/components/Button.vue'
import { Smartphone } from '@lucide/vue'
import { useConnection } from '../../composables/use-connection'
import { usePhone } from '../../composables/use-phone'
import { useRemoteText } from '../../composables/use-remote-text'

const { installed, needsHelp, install } = usePhone().installation
const t = useRemoteText()
const { leave } = useConnection()
/** Abmelden fragt nach: Danach braucht es am Rechner einen neuen Code. */
const leaving = ref(false)
const signOut = useTemplateRef<{ $el: HTMLElement }>('signOut')
const cancel = useTemplateRef<{ $el: HTMLElement }>('cancel')
async function ask(open: boolean): Promise<void> {
  leaving.value = open
  await nextTick()
  const button = (open ? cancel : signOut).value?.$el
  button?.focus({ preventScroll: true })
  button?.scrollIntoView({ block: 'nearest' })
}
</script>

<template>
  <div class="grid gap-2 px-3 pt-4">
    <UButton
      v-if="!installed && !leaving"
      block
      color="neutral"
      variant="outline"
      :icon="Smartphone"
      @click="install"
      >{{ t.install }}</UButton
    >
    <p v-if="needsHelp" class="m-0 text-sm text-muted" role="status">{{ t.installHelp }}</p>
    <UButton v-if="!leaving" ref="signOut" block color="neutral" variant="ghost" @click="ask(true)">{{
      t.signOut
    }}</UButton>
    <div v-else class="grid grid-cols-2 gap-2 rounded-xl border border-default bg-elevated px-4 py-3">
      <p class="col-span-2 m-0" role="status">{{ t.confirmSignOut }}</p>
      <UButton ref="cancel" class="justify-center" color="neutral" variant="outline" @click="ask(false)">{{
        t.cancel
      }}</UButton>
      <UButton class="justify-center" color="error" @click="leave">{{ t.signOut }}</UButton>
    </div>
  </div>
</template>
