<script setup lang="ts">
/** Steht nur da, wenn der Rechner nicht antwortet: Das Gezeigte bleibt stehen und nennt seinen Stand. Geschlossen kommt er erst beim nächsten Abriss wieder. */
import { WifiOff } from '@lucide/vue'
import { computed, ref, watch } from 'vue'
import { currentLocale } from '../../../composables/use-i18n'
import { useConnection } from '../../composables/use-connection'
import { useRemoteText } from '../../composables/use-remote-text'
import TopAlert from '../frame/TopAlert.vue'

const { online, seenAt } = useConnection()
const t = useRemoteText()
const seen = computed(
  () => seenAt.value && new Intl.DateTimeFormat(currentLocale(), { timeStyle: 'short' }).format(seenAt.value)
)
const closed = ref(false)
watch(online, () => (closed.value = false))
</script>

<template>
  <TopAlert
    v-if="!online && !closed"
    data-slot="offline"
    role="alert"
    color="warning"
    :icon="WifiOff"
    :title="t.disconnected"
    :text="seen ? t.asOf(seen) : undefined"
    @close="closed = true"
  />
</template>
