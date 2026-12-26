<script setup lang="ts">
/** Wie voll der Kontext ist, mit Zahlen, und was mit dem Chat selbst geht: umbenennen, wecken, archivieren (remote-control/60, 67). */
import { computed, onMounted, ref, useTemplateRef } from 'vue'
import { MAX_NAME } from '../../../../../shared/contract/values'
import type { RemoteContext, RemoteView } from '../../../../../shared/remote'
import { currentLocale, useMessages } from '../../../composables/use-i18n'
import { fractionPercent } from '../../../util/format'
import { useRemoteText } from '../../composables/use-remote-text'
import ConfirmDock from './ConfirmDock.vue'
import NameDock from './NameDock.vue'
import WakeDock from './WakeDock.vue'
import ScreenDock from '../frame/ScreenDock.vue'

const props = defineProps<{
  context: RemoteContext | undefined
  /** So viele Zweige gehen mit ihm ins Archiv; fehlt, wo er sich von hier nicht archivieren lässt. */
  branches: number | undefined
  /** Ein nativer Chat, den dieses Gerät umbenennen (remote-control/204) und wecken lassen darf (124). */
  managed: boolean
  /** Sein heutiger Name. */
  name: string
  /** Gibt ihm einen anderen; `false`, wenn der Rechner ihn nicht annahm. */
  rename: (name: string) => Promise<boolean>
  wake: RemoteView['wake']
  /** Setzt das Wecken; `false`, wenn der Rechner es nicht annahm. */
  setWake: (on: { file: string; text: string } | undefined) => Promise<boolean>
  /** Eine Eingabe ist unterwegs oder die Verbindung fehlt. */
  offline: boolean
  /** Gerade nicht, etwa solange der Agent arbeitet. */
  locked: boolean
}>()
const emit = defineEmits<{ close: []; archive: [] }>()
const t = useRemoteText()
const messages = useMessages()
/** Vom Handy führt kein Weg zurück; darum fragt es nach und nennt die Zweige. */
const confirming = ref(false)
const waking = ref(false)
const naming = ref(false)
/** Nahm der Rechner den Namen nicht an, bleibt er stehen; der Grund steht darüber. */
async function save(name: string): Promise<void> {
  if (await props.rename(name)) emit('close')
}
async function wakeOn(on: { file: string; text: string } | undefined): Promise<void> {
  if (await props.setWake(on)) emit('close')
}
const group = useTemplateRef<{ $el: HTMLElement }>('group')
const usage = computed(() => {
  if (!props.context) return messages.value.nativeOptions.measure.states.unknown
  const { used, limit, fraction, current } = props.context
  const number = new Intl.NumberFormat(currentLocale())
  return [
    t.value.context.used(number.format(used), number.format(limit)),
    fractionPercent(fraction),
    current ? undefined : messages.value.nativeOptions.measure.states['last-known']
  ]
    .filter(Boolean)
    .join(' · ')
})
// Der untere Rand hat gewechselt; ohne das begänne die Tastatur wieder oben auf der Seite.
onMounted(() => group.value?.$el.focus({ preventScroll: true }))
</script>

<template>
  <ConfirmDock
    v-if="confirming && branches !== undefined"
    :question="`${t.tree.archive(branches)}?`"
    :action="t.tree.archive(0)"
    :locked="locked"
    @cancel="confirming = false"
    @confirm="$emit('archive')"
  />
  <NameDock
    v-else-if="naming"
    :title="t.rename"
    :label="t.chatName"
    :name="name"
    :limit="MAX_NAME"
    :underway="offline"
    @close="naming = false"
    @save="save"
  />
  <WakeDock v-else-if="waking" :wake="wake" :locked="offline" @close="waking = false" @set="wakeOn" />
  <ScreenDock v-else ref="group" choice role="group" tabindex="-1" :aria-label="messages.nativeOptions.context">
    <p>{{ usage }}</p>
    <button type="button" class="button" @click="$emit('close')">{{ t.close }}</button>
    <button v-if="managed" type="button" class="button" @click="naming = true">{{ t.rename }}</button>
    <button v-if="managed" type="button" class="button" @click="waking = true">{{ t.wake.title }}</button>
    <button v-if="branches !== undefined" type="button" class="button" :disabled="locked" @click="confirming = true">
      {{ t.tree.archive(branches) }}
    </button>
  </ScreenDock>
</template>
