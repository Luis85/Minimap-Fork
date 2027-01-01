<script setup lang="ts">
import { computed, ref } from 'vue'
import RoutineProject from './RoutineProject.vue'
/**
 * Einstellungen in zwei Teilen: was zum Projekt gehört (Checks und Agenten) und was nur dieses Gerät betrifft (womit neue Chats beginnen,
 * Mitteilungen, Verbindung, Rechte, Version, Abmelden). Die Rechte vergibt nur der Rechner.
 */
import { Bot, ListChecks, Clock } from '@lucide/vue'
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
import GroupTitle from '../ui/GroupTitle.vue'
import RowButton from '../ui/RowButton.vue'

const { navigation, telling, projects } = usePhone()
const t = useRemoteText()
const chosen = useChosenProject(() => [])
const { device } = useConnection()
const mayManage = computed(() => device.value.start && device.value.control)
const showRoutines = ref(false)
const projectId = ref('')
function openRoutines() {
  const open = projects.open.value
  const matches = open.filter((item) => item.name === chosen.value)
  projectId.value = (open.length === 1 ? open[0] : matches.length === 1 ? matches[0] : undefined)?.id ?? ''
  showRoutines.value = true
}
const { available, checked, on, denied, toggle } = useNotifications()
</script>

<template>
  <ScreenView>
    <template #header>
      <ScreenTop :title="t.tabs.device" root />
    </template>
    <ScreenContent>
      <div class="-mx-2 pb-6">
        <section data-slot="of-project">
          <GroupTitle>{{ chosen ? `${t.project} ${chosen}` : t.project }}</GroupTitle>
          <RowButton :title="t.checks.title" :icon="ListChecks" row="checks" @click="navigation.openChecks()" />
          <RowButton
            v-if="mayManage && projects.open.value.length"
            :title="t.routines.title"
            :icon="Clock"
            @click="openRoutines"
          />
          <RoutineProject v-if="showRoutines && mayManage" :initial="projectId" @close="showRoutines = false" />
          <RowButton
            v-if="device.inbox"
            :title="t.agents.title"
            :icon="Bot"
            :row="createRow"
            @click="navigation.openAgents()"
          />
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
          <div class="px-3 pt-5">
            <h3 class="m-0 text-base font-semibold text-highlighted">{{ t.sight.title }}</h3>
            <div class="min-h-11">
              <SwitchButton class="notify" :on="telling" :label="t.sight.tell" @toggle="telling = !telling" />
            </div>
          </div>
          <DeviceFacts />
          <DeviceExit />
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
