<script setup lang="ts">
/** Rechner, Verbindung, Rechte und Version dieses Geräts. */
import { computed } from 'vue'
import { currentLocale } from '../../../composables/use-i18n'
import { useConnection } from '../../composables/use-connection'
import { useRemoteText } from '../../composables/use-remote-text'
import FactRow from '../ui/FactRow.vue'

const t = useRemoteText()
const { live, online, seenAt, device } = useConnection()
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
const connection = computed(() =>
  [live.value ? t.value.isConnected : t.value.reconnecting, lastSeen.value].filter(Boolean).join(' · ')
)
</script>

<template>
  <dl class="mx-3 mt-5 mb-0 grid gap-3 rounded-xl border border-default bg-elevated px-4 py-3">
    <FactRow :name="t.computer">{{ computer }}</FactRow>
    <FactRow :name="t.connection"><span role="status">{{ connection }}</span></FactRow>
    <FactRow v-if="device.label" :name="t.marker"><span class="font-mono">{{ device.label }}</span></FactRow>
    <FactRow v-for="(granted, right) in rights" :key="right" :name="t.right[right]"
      ><span :class="{ 'text-success': granted }">{{ granted ? t.allowed : t.off }}</span></FactRow
    >
    <FactRow v-if="version" :name="t.version">{{ version }}</FactRow>
  </dl>
</template>
