<script setup lang="ts">
/**
 * Einstellungen in zwei Teilen: was zum Projekt gehört (die Agenten) und was nur dieses Gerät betrifft (womit neue Chats beginnen,
 * Mitteilungen, Verbindung, Rechte, Version, Abmelden). Die Rechte vergibt nur der Rechner.
 */
import { ref } from 'vue'
import { Bot } from '@lucide/vue'
import SwitchButton from '../../../components/ui/SwitchButton.vue'
import { useChosenProject } from '../../composables/use-chosen-project'
import { useConnection } from '../../composables/use-connection'
import { useNotifications } from '../../composables/use-notifications'
import { usePhone } from '../../composables/use-phone'
import { useRemoteText } from '../../composables/use-remote-text'
import { createRow } from '../../composables/use-view-focus'
import DeviceExit from './DeviceExit.vue'
import DeviceFacts from './DeviceFacts.vue'
import StartDefaults from './StartDefaults.vue'
import UpdateNews from './UpdateNews.vue'
import ScreenContent from '../frame/ScreenContent.vue'
import ScreenTop from '../frame/ScreenTop.vue'
import ScreenView from '../frame/ScreenView.vue'
import ProbeView from '../probe/ProbeView.vue'
import GroupTitle from '../ui/GroupTitle.vue'
import RowButton from '../ui/RowButton.vue'

const { navigation, telling } = usePhone()
const t = useRemoteText()
const chosen = useChosenProject(() => [])
const { device } = useConnection()
const { available, checked, on, denied, toggle } = useNotifications()
/** Die Proben vor 276, 292 und 295. */
const probing = ref(false)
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
          <DeviceFacts />
          <DeviceExit />
          <RowButton :title="t.probe.title" @click="probing = true" />
          <UpdateNews />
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
