<script setup lang="ts">
/** „Mehr zum Chat“ (remote-control/221, 261): nur Angaben. Was sich mit ihm tun lässt, steht im Menü (`ChatMenu.vue`). */
import { computed } from 'vue'
import type { RemoteRow, RemoteView } from '../../../../../shared/remote'
import type { RemotePull } from '../../../../../shared/remote/pulls'
import type { ChatLink } from '../../../../../shared/sessions/chat-links'
import type { DoingsPlace, FactsTab } from '../../sessions/doings'
import BottomSheet from '../frame/BottomSheet.vue'
import ChatFacts from './ChatFacts.vue'

const props = defineProps<{
  session: RemoteRow
  status: RemoteRow['status']
  /** Sein Status als Wort. */
  word: string
  view: RemoteView | undefined
  /** Sein Pull Request, etwa „#12“. */
  pull: string | undefined
  /** Warum der Rechner die letzte Eingabe nicht annahm. */
  problem: string | undefined
  /** Löst eine Verknüpfung (238). */
  unlink: (link: ChatLink) => Promise<boolean>
  /** Eine Eingabe ist unterwegs oder die Verbindung fehlt. */
  locked: boolean
  /** Aus seinen Änderungen kann jetzt ein Pull Request entstehen. */
  creatable: boolean
  /** Sein Gespräch hat eine Mindmap. */
  mapped: boolean
  /** Der Reiter, mit dem es beginnt. */
  first?: FactsTab
}>()
/** Statt der Angaben, solange sie noch fehlen. */
defineSlots<{ default?(): unknown }>()
const emit = defineEmits<{ close: []; open: [pull: RemotePull]; create: []; map: []; events: [] }>()
/** Ein nativer Chat eines offenen Projekts, den dieses Gerät ändern darf. */
const native = computed(() => !!props.view?.control && !props.view.closed && props.session.kind === 'native')
const ways = computed((): DoingsPlace[] => [
  ...(props.mapped ? (['map'] as const) : []),
  ...(native.value && props.view?.events ? (['events'] as const) : [])
])
function show(place: DoingsPlace): void {
  if (place === 'map') emit('map')
  else emit('events')
}
</script>

<template>
  <BottomSheet steady :title="session.title" :note="word" @close="$emit('close')">
    <p v-if="problem" class="m-0 px-4 py-1 text-error" role="alert">{{ problem }}</p>
    <div class="px-4">
      <slot
        ><ChatFacts
          :first="first"
          :session="session"
          :status="status"
          :context="view?.context"
          :allows-all="!!view?.allowsAll"
          :pull="pull"
          :control="native"
          :locked="locked"
          :unlink="unlink"
          :creatable="creatable"
          :subscriptions="view?.events?.items.length ?? 0"
          :ways="ways"
          @open="$emit('open', $event)"
          @create="$emit('create')"
          @show="show"
      /></slot>
    </div>
  </BottomSheet>
</template>
