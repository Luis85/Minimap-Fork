<script setup lang="ts">
/**
 * Einstellungen in zwei Teilen: was zum Projekt gehört (die Agenten) und was nur dieses Gerät betrifft (womit neue Chats beginnen,
 * Mitteilungen, Verbindung, Rechte, Version, Abmelden). Die Rechte vergibt nur der Rechner.
 */
import { computed, nextTick, ref, useTemplateRef } from 'vue'
import UButton from '@nuxt/ui/components/Button.vue'
import { Bot, Smartphone } from '@lucide/vue'
import SwitchButton from '../../../components/ui/SwitchButton.vue'
import { currentLocale } from '../../../composables/use-i18n'
import { useChosenProject } from '../../composables/use-chosen-project'
import { useConnection } from '../../composables/use-connection'
import { useNotifications } from '../../composables/use-notifications'
import { usePhone } from '../../composables/use-phone'
import { useRemoteText } from '../../composables/use-remote-text'
import { createRow } from '../../composables/use-view-focus'
import StartDefaults from './StartDefaults.vue'
import UpdateNews from './UpdateNews.vue'
import ScreenContent from '../frame/ScreenContent.vue'
import ScreenTop from '../frame/ScreenTop.vue'
import ScreenView from '../frame/ScreenView.vue'
import ProbeView from '../probe/ProbeView.vue'
import FactRow from '../ui/FactRow.vue'
import GroupTitle from '../ui/GroupTitle.vue'
import RowButton from '../ui/RowButton.vue'

const { navigation, installation, telling } = usePhone()
const { installed, needsHelp, install } = installation
const t = useRemoteText()
const chosen = useChosenProject(() => [])
const { live, online, seenAt, device, leave } = useConnection()
const { available, checked, on, denied, toggle } = useNotifications()
const computer = location.host
const version = import.meta.env.MINIMAP_VERSION
const rights = computed(() => ({
  read: true,
  send: true,
  control: device.value.control,
  start: device.value.start
}))
/** Getrennt steht da, von wann das Gezeigte ist. */
const lastSeen = computed(() =>
  online.value || seenAt.value === undefined
    ? undefined
    : t.value.asOf(new Date(seenAt.value).toLocaleTimeString(currentLocale(), { hour: '2-digit', minute: '2-digit' }))
)
/** Die Proben vor 276, 292 und 295. */
const probing = ref(false)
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
  <ProbeView v-if="probing" @close="probing = false" />
  <ScreenView v-else>
    <template #header>
      <ScreenTop :title="t.tabs.device" root />
    </template>
    <ScreenContent>
      <div class="-mx-2 pb-6">
        <section v-if="device.inbox" data-slot="of-project">
          <GroupTitle>{{ chosen ? `${t.project} ${chosen}` : t.project }}</GroupTitle>
          <RowButton :title="t.agents.title" :icon="Bot" :row="createRow" @click="navigation.openAgents()" />
        </section>
        <section data-slot="of-device">
          <GroupTitle>{{ t.thisDevice }}</GroupTitle>
          <StartDefaults />
          <div class="px-3 pt-5">
            <h3 class="m-0 text-base font-semibold text-highlighted">{{ t.notifications }}</h3>
            <div class="min-h-11">
              <SwitchButton
                v-if="available || !checked"
                class="notify"
                :on="on"
                :label="t.whileOpen"
                :disabled="!checked"
                @toggle="toggle"
              />
              <p v-else class="m-0 pt-1 text-sm text-muted">{{ t.trust }}</p>
            </div>
            <p v-if="denied" class="m-0 text-sm text-error" role="alert">{{ t.notAllowed }}</p>
          </div>
          <div v-if="!device.served" class="px-3 pt-5">
            <h3 class="m-0 text-base font-semibold text-highlighted">{{ t.sight.title }}</h3>
            <div class="min-h-11">
              <SwitchButton class="notify" :on="telling" :label="t.sight.tell" @toggle="telling = !telling" />
            </div>
          </div>
          <dl class="mx-3 mt-5 mb-0 grid gap-3 rounded-xl border border-default bg-elevated px-4 py-3">
            <FactRow :name="t.computer">{{ computer }}</FactRow>
            <FactRow :name="t.connection"
              ><span role="status">{{
                [live ? t.isConnected : t.reconnecting, lastSeen].filter(Boolean).join(' · ')
              }}</span></FactRow
            >
            <FactRow v-if="device.label" :name="t.marker"><span class="font-mono">{{ device.label }}</span></FactRow>
            <FactRow v-for="(granted, right) in rights" :key="right" :name="t.right[right]"
              ><span :class="{ 'text-success': granted }">{{ granted ? t.allowed : t.off }}</span></FactRow
            >
            <FactRow v-if="version" :name="t.version">{{ version }}</FactRow>
          </dl>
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
          <UpdateNews />
          <RowButton :title="t.probe.title" @click="probing = true" />
        </section>
      </div>
    </ScreenContent>
  </ScreenView>
</template>

<style scoped>
.notify {
  height: 44px;
  margin-left: -6px;
  font-size: var(--text-base);
}
</style>
