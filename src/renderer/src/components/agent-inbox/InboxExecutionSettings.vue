<script setup lang="ts">
import { computed, ref } from 'vue'
import { useMessages } from '../../composables/use-i18n'
import { useInboxDelivery } from '../../stores/inbox-delivery'
import { useDialogsStore } from '../../stores/dialogs'
import InboxDeliverySettings from './InboxDeliverySettings.vue'

import { useInboxStore } from '../../stores/inbox'
const inbox = useInboxStore()
const delivery = useInboxDelivery()
const dialogs = useDialogsStore()
const t = useMessages()
const words = computed(() => t.value.inbox.view)
const active = computed(() => delivery.snapshot.deliveries.filter((d) => d.status === 'running'))
const settings = computed(() => delivery.snapshot.settings)
const labels = computed(() => t.value.inbox.delivery.settings)
const uncertain = computed(() => delivery.snapshot.deliveries.filter((d) => d.status === 'uncertain'))
const fields = [
  'hourly',
  'perAgent',
  'queue',
  'activeChains',
  'concurrent',
  'activations',
  'delegations',
  'turnMinutes',
  'chainMinutes'
] as const
const edit = ref(false)
const failed = ref(false)
const busy = ref(false)

async function pause() {
  busy.value = true
  failed.value = 'reason' in (await delivery.configure({ ...settings.value, paused: !settings.value.paused }))
  busy.value = false
}
async function stopAgent(recipient: string) {
  busy.value = true
  failed.value =
    'reason' in
    (await delivery.manage({
      action: 'agent',
      recipient,
      paused: !delivery.snapshot.pausedAgents?.includes(recipient)
    }))
  busy.value = false
}
async function stop() {
  if (
    !(await dialogs.confirm({
      title: labels.value.emergency,
      body: labels.value.stopDetail,
      action: t.value.inbox.delivery.actions.stop,
      name: 'inbox-stop-all'
    }))
  )
    return
  busy.value = true
  failed.value = 'reason' in (await delivery.manage({ action: 'emergency' }))
  busy.value = false
}
</script>
<template>
  <div class="row">
    {{ settings.paused ? t.inbox.delivery.settings.paused : words.starts }}
    <button class="button" :disabled="busy" @click="pause">
      {{ settings.paused ? words.resume : words.pause }}
    </button>
  </div>
  <div class="row">
    {{ words.current }} · {{ active.length }}
    <button class="button" :disabled="busy" @click="stop">{{ labels.emergency }}</button>
  </div>
  <p v-for="row in uncertain" :key="row.id" role="status">
    {{ labels.uncertain }} · {{ row.recipient }} · {{ t.inbox.delivery.status.uncertain }}
  </p>
  <h3 class="inbox-settings-heading">{{ labels.agents }}</h3>
  <div v-for="profile in inbox.profiles.filter((p) => p.provider !== 'mailbox')" :key="profile.id" class="row">
    {{ profile.name }}
    <button class="button" :disabled="busy" @click="stopAgent(profile.id)">
      {{ delivery.snapshot.pausedAgents?.includes(profile.id) ? words.resume : words.pause }}
    </button>
  </div>
  <h3 class="inbox-settings-heading">{{ t.inbox.delivery.settings.limits }}</h3>
  <div v-for="key in fields" :key="key" class="row">
    <span>{{ t.inbox.delivery.settings.fields[key] }}</span>{{ settings[key] ?? 0 }}
  </div>
  <button class="button" @click="edit = true">{{ words.editLimits }}</button>
  <InboxDeliverySettings v-if="edit" @close="edit = false" />
  <p v-if="failed" role="alert">{{ t.inbox.delivery.commandFailed }}</p>
</template>
<style scoped>
.row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  min-height: 50px;
  padding: 8px 0;
  font-variant-numeric: tabular-nums;
}
.row + .row {
  border-top: 1px solid var(--line);
}
</style>
