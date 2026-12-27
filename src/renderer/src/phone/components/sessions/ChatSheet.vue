<script setup lang="ts">
/**
 * „Mehr zum Chat“ (remote-control/221): Kontingent, Kontext, Verbrauch und Umgebung, darunter, was mit ihm selbst geht:
 * umbenennen, wecken (124, 139), was sein Agent darf (138), archivieren (67). Jeder dieser Schritte nimmt den Platz der Angaben ein.
 */
import UButton from '@nuxt/ui/components/Button.vue'
import { computed, ref } from 'vue'
import { MAX_NAME } from '../../../../../shared/contract/values'
import type { RemoteRow, RemoteView } from '../../../../../shared/remote'
import type { RemotePull } from '../../../../../shared/remote/pulls'
import type { ChatLink } from '../../../../../shared/sessions/chat-links'
import { useRemoteText } from '../../composables/use-remote-text'
import type { DoingsPlace } from '../../sessions/doings'
import BottomSheet from '../frame/BottomSheet.vue'
import ChatFacts from './ChatFacts.vue'
import ConfirmDock from './ConfirmDock.vue'
import NameDock from './NameDock.vue'
import EventWakes from './EventWakes.vue'
import WakeDock from './WakeDock.vue'

const props = defineProps<{
  session: RemoteRow
  status: RemoteRow['status']
  view: RemoteView | undefined
  /** Sein Pull Request, etwa „#12“. */
  pull: string | undefined
  /** So viele Zweige gehen mit ihm ins Archiv; fehlt, wo er sich von hier nicht archivieren lässt. */
  branches: number | undefined
  /** Warum der Rechner die letzte Eingabe nicht annahm. */
  problem: string | undefined
  /** Gibt ihm einen anderen Namen; `false`, wenn der Rechner ihn nicht annahm. */
  rename: (name: string) => Promise<boolean>
  /** Setzt das Wecken; `false`, wenn der Rechner es nicht annahm. */
  setWake: (on: { file: string; text: string } | undefined) => Promise<boolean>
  /** Dasselbe für die tägliche Uhrzeit (139). */
  setDaily: (on: { time: string; text: string } | undefined) => Promise<boolean>
  /** Ändert, was seinen Agenten wecken darf (138). */
  setEvents: (change: 'allow' | 'forbid' | 'end', subscription?: string) => Promise<boolean>
  /** Löst eine Verknüpfung (238). */
  unlink: (link: ChatLink) => Promise<boolean>
  /** Eine Eingabe ist unterwegs oder die Verbindung fehlt. */
  offline: boolean
  /** Gerade nicht, etwa solange der Agent arbeitet. */
  locked: boolean
  /** Aus seinen Änderungen kann jetzt ein Pull Request entstehen. */
  creatable: boolean
  /** So viele andere Chats hat sein Gespräch; fehlt, wo es keine Mindmap gibt. */
  others: number | undefined
}>()
const emit = defineEmits<{ close: []; archive: []; open: [pull: RemotePull]; create: []; map: [] }>()
const t = useRemoteText()
/** Ein nativer Chat eines offenen Projekts, den dieses Gerät ändern darf. */
const native = computed(() => !!props.view?.control && !props.view.closed && props.session.kind === 'native')
/** Vom Handy führt aus dem Archiv kein Weg zurück; darum fragt es nach und nennt die Zweige. */
const step = ref<'name' | 'wake' | 'daily' | 'events' | 'archive'>()
const ways = computed((): DoingsPlace[] => [
  ...(props.others !== undefined ? (['map'] as const) : []),
  ...(native.value && props.view?.events ? (['events'] as const) : [])
])
function show(place: DoingsPlace): void {
  if (place === 'map') emit('map')
  else step.value = 'events'
}
const title = computed(() => {
  const titles = {
    name: t.value.rename,
    wake: t.value.wake.title,
    daily: t.value.wake.daily,
    events: t.value.wake.events,
    archive: t.value.tree.archive(0)
  }
  return step.value ? titles[step.value] : t.value.about.title
})
/** Nahm der Rechner es nicht an, bleibt die Eingabe stehen; der Grund steht darüber. */
async function save(work: Promise<boolean>): Promise<void> {
  if (await work) emit('close')
}
</script>

<template>
  <BottomSheet :title="title" @close="$emit('close')">
    <p v-if="problem" class="problem text-error" role="alert">{{ problem }}</p>
    <ConfirmDock
      v-if="step === 'archive' && branches !== undefined"
      :question="`${t.tree.archive(branches)}?`"
      :action="t.tree.archive(0)"
      :locked="locked"
      @cancel="step = undefined"
      @confirm="$emit('archive')"
    />
    <NameDock
      v-else-if="step === 'name'"
      :title="t.rename"
      :label="t.chatName"
      :name="session.title"
      :limit="MAX_NAME"
      :underway="offline"
      @close="step = undefined"
      @save="save(props.rename($event))"
    />
    <WakeDock
      v-else-if="step === 'wake'"
      by="file"
      :title="title"
      :wake="view?.wake && { ...view.wake, when: view.wake.file }"
      :locked="offline"
      @close="step = undefined"
      @set="save(props.setWake($event && { file: $event.when, text: $event.text }))"
    />
    <WakeDock
      v-else-if="step === 'daily'"
      by="time"
      :title="title"
      :wake="view?.daily && { ...view.daily, when: view.daily.time }"
      :locked="offline"
      @close="step = undefined"
      @set="save(props.setDaily($event && { time: $event.when, text: $event.text }))"
    />
    <EventWakes
      v-else-if="step === 'events' && view?.events"
      :events="view.events"
      :locked="offline"
      @close="step = undefined"
      @change="(change, subscription) => void props.setEvents(change, subscription)"
    />
    <div v-else class="overview">
      <ChatFacts
        :session="session"
        :status="status"
        :context="view?.context"
        :allows-all="!!view?.allowsAll"
        :pull="pull"
        :control="native"
        :locked="offline"
        :unlink="unlink"
        :creatable="creatable"
        :subscriptions="view?.events?.items.length ?? 0"
        :ways="ways"
        @open="$emit('open', $event)"
        @create="$emit('create')"
        @show="show"
      />
      <div class="ways">
        <UButton v-if="others !== undefined" color="neutral" variant="outline" @click="$emit('map')">
          {{ t.tree.open(others) }}
        </UButton>
        <!-- Umbenennen (remote-control/204) und wecken lässt sich ein nativer Chat eines offenen Projekts. -->
        <template v-if="native">
          <UButton color="neutral" variant="outline" @click="step = 'name'">{{ t.rename }}</UButton>
          <UButton color="neutral" variant="outline" @click="step = 'wake'">{{ t.wake.title }}</UButton>
          <UButton color="neutral" variant="outline" @click="step = 'daily'">{{ t.wake.daily }}</UButton>
          <UButton v-if="view?.events" color="neutral" variant="outline" @click="step = 'events'">{{
            t.wake.events
          }}</UButton>
        </template>
        <UButton
          v-if="branches !== undefined"
          color="neutral"
          variant="outline"
          :disabled="locked"
          @click="step = 'archive'"
        >
          {{ t.tree.archive(branches) }}
        </UButton>
      </div>
    </div>
  </BottomSheet>
</template>

<style scoped>
.problem {
  margin: 0;
  padding: 4px 16px;
  font-size: var(--text-m);
}

.overview {
  padding: 0 16px;
}

.ways {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  padding-top: 6px;
}

.ways > button {
  flex: 1 1 auto;
}
</style>
