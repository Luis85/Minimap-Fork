<script setup lang="ts">
/**
 * Mehr zum Hinweis in der Titelleiste (remote-control/379): seit wann die Verbindung fehlt und ein neuer Versuch, die neue
 * Fassung der Seite (123) oder der ganze Satz. Vorleser hören jeden Hinweis und die Rückkehr der Verbindung einmal.
 */
import UButton from '@nuxt/ui/components/Button.vue'
import { computed, ref, watch } from 'vue'
import { useConnection } from '../../composables/use-connection'
import { useAttached } from '../../composables/use-images'
import { usePhone } from '../../composables/use-phone'
import { useRemoteText } from '../../composables/use-remote-text'
import { useTop } from '../../composables/use-top-line'
import { currentLocale } from '../../../composables/use-i18n'
import BottomSheet from '../frame/BottomSheet.vue'

const { online, newer, seenAt, writing } = useConnection()
const { sessions } = usePhone()
const { sheet, close, lineOf } = useTop()
const t = useRemoteText()

const since = computed(() => {
  if (sheet.value?.kind !== 'offline' || !seenAt.value) return undefined
  const day = new Date(seenAt.value).toDateString() === new Date().toDateString() ? {} : { weekday: 'short' as const }
  const format = new Intl.DateTimeFormat(currentLocale(), { ...day, hour: '2-digit', minute: '2-digit' })
  return t.value.since(format.format(seenAt.value))
})
const trying = ref(false)
async function retry(): Promise<void> {
  trying.value = true
  await sessions.refresh()
  trying.value = false
}

const attached = useAttached()
/** Der erste Tipp fand Anhänge; erst der zweite lädt. Von selbst lädt die Seite nie. */
const warned = ref(false)
watch(newer, () => (warned.value = false))
const loses = computed(() => warned.value && attached())
function reload(): void {
  if (attached() && !warned.value) warned.value = true
  else location.reload()
}

/** Die Verbindung war weg und ist wieder da. */
const returned = ref(false)
watch(online, (now) => (returned.value = now))
const line = computed(() => lineOf(false))
const said = computed(() =>
  [returned.value && t.value.isConnected, line.value?.title ?? line.value?.text].filter(Boolean).join('. ')
)
</script>

<template>
  <p class="visually-hidden" role="status">{{ said }}</p>
  <BottomSheet v-if="sheet" :title="sheet.title ?? sheet.text" v-bind="since ? { note: since } : {}" @close="close">
    <div v-if="sheet.kind !== 'news'" class="grid gap-3 px-4 pt-3">
      <UButton v-if="sheet.kind === 'offline'" block :loading="trying" @click="retry">{{ t.retry }}</UButton>
      <template v-else>
        <p v-if="loses" class="m-0 text-warning" role="alert">{{ t.update.loses }}</p>
        <UButton block :disabled="writing || !online" @click="reload">{{ t.update.reload }}</UButton>
      </template>
    </div>
  </BottomSheet>
</template>
