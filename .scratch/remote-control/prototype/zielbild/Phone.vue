<script setup lang="ts">
/** Die Handyseite: Hinweise über allem, die Ansicht, die Navigation. Welche Ansicht zu einer Kennung gehört, steht hier. */
import { computed, ref, inject, watch, type Component } from 'vue'
import type { ViewId } from './map'
import TabBar from './parts/TabBar.vue'
import { imagesKey } from '../../../../src/renderer/src/phone/composables/use-images'
import { useSwipe } from './gestures'
import { back, here, missing, s, say } from './store'
import AgentList from './views/AgentList.vue'
import AgentView from './views/AgentView.vue'
import BacklogView from './views/BacklogView.vue'
import ChatList from './views/ChatList.vue'
import ChatMap from './views/ChatMap.vue'
import ChatPath from './views/ChatPath.vue'
import ChatView from './views/ChatView.vue'
import DraftPull from './views/DraftPull.vue'
import EventList from './views/EventList.vue'
import FeatureView from './views/FeatureView.vue'
import FeedbackChat from './views/FeedbackChat.vue'
import FeedbackReview from './views/FeedbackReview.vue'
import HomeView from './views/HomeView.vue'
import IdeaDraft from './views/IdeaDraft.vue'
import InboxList from './views/InboxList.vue'
import InboxShare from './views/InboxShare.vue'
import InboxThread from './views/InboxThread.vue'
import NewChat from './views/NewChat.vue'
import PairingView from './views/PairingView.vue'
import PlanPull from './views/PlanPull.vue'
import PullView from './views/PullView.vue'
import SettingsView from './views/SettingsView.vue'
import TicketView from './views/TicketView.vue'
import WatcherForm from './views/WatcherForm.vue'
import WatcherList from './views/WatcherList.vue'

const screens: Record<ViewId, Component> = {
  Z1: PairingView,
  Z2: PairingView,
  Z3: PairingView,
  H1: HomeView,
  C1: ChatList,
  C2: ChatMap,
  C3: ChatView,
  C4: NewChat,
  C5: IdeaDraft,
  C6: ChatPath,
  C7: DraftPull,
  C8: ChatView,
  I1: InboxList,
  I2: InboxThread,
  I3: InboxShare,
  B1: BacklogView,
  B2: PullView,
  B3: BacklogView,
  B4: FeatureView,
  B5: BacklogView,
  B6: TicketView,
  B7: PlanPull,
  E1: SettingsView,
  E2: AgentList,
  E3: AgentView,
  E4: WatcherList,
  E5: EventList,
  E6: WatcherForm,
  F1: FeedbackChat,
  F2: FeedbackReview
}
/** Die drei Bereiche des Backlogs und „Mehr zum Chat“ sind Lagen derselben Ansicht und bauen sie nicht neu auf. */
const same: Partial<Record<ViewId, ViewId>> = { B3: 'B1', B5: 'B1', C8: 'C3' }
const key = computed(() => `${same[here.value.view] ?? here.value.view}=${here.value.id ?? ''}`)
const gate = computed(() => here.value.view[0] === 'Z')

const swipe = useSwipe()
const attachments = inject(imagesKey)
const warning = ref(false)
const dismissed = ref(false)
watch(
  () => s.is.offline,
  () => (dismissed.value = false)
)

function reload() {
  if (
    attachments &&
    [...attachments.images.values(), ...attachments.files.values()].some((items) => items.length) &&
    !warning.value
  ) {
    warning.value = true
    return
  }
  warning.value = false
  attachments?.forget()
  s.is.newVersion = false
  say('Neue Fassung geladen. Du bist an derselben Stelle.')
}
</script>

<template>
  <main
    id="phone"
    v-on="swipe"
    class="relative flex h-full flex-col overflow-hidden bg-default pt-[env(safe-area-inset-top)] text-[15px] text-default [transform:translateZ(0)]"
  >
    <div
      v-if="!gate && ((s.is.offline && !dismissed) || s.is.newVersion)"
      class="notices flex max-h-[42dvh] shrink-0 flex-col gap-1 overflow-y-auto p-2"
    >
      <UAlert
        v-if="s.is.offline && !dismissed"
        :close="{ 'aria-label': 'Schließen' }"
        @update:open="dismissed = true"
        color="warning"
        variant="subtle"
        icon="i-lucide-wifi-off"
        title="Getrennt"
        description="Stand 09:12 Uhr · Lesen möglich."
      />
      <UAlert
        v-if="s.is.newVersion"
        color="primary"
        variant="subtle"
        icon="i-lucide-refresh-cw"
        title="Neue Fassung"
        :description="warning ? 'Bilder und Dateien gehen beim Neuladen verloren. Dein Text bleibt.' : 'Dein Text bleibt stehen.'"
        orientation="horizontal"
        :actions="[{ label: warning ? 'Trotzdem neu laden' : 'Neu laden', color: 'primary', onClick: reload }]"
        :close="{ 'aria-label': 'Schließen' }"
        @update:open="((s.is.newVersion = false), (warning = false))"
      />
    </div>
    <UEmpty
      v-if="missing"
      :as="{ title: 'h1' }"
      class="m-auto"
      title="Nicht mehr verfügbar"
      description="Prüfe das Projekt oder öffne die Liste erneut."
      :actions="[{ label: 'Zurück', onClick: back }]"
    />
    <component v-else :is="screens[here.view]" :key="key" />
    <TabBar v-if="!gate" />
    <Transition
      enter-from-class="opacity-0"
      leave-to-class="opacity-0"
      enter-active-class="transition"
      leave-active-class="transition"
    >
      <p
        v-if="s.toast"
        role="status"
        class="pointer-events-none absolute inset-x-4 bottom-24 z-50 rounded-lg border border-accented bg-accented px-4 py-3 text-center"
      >
        {{ s.toast }}
      </p>
    </Transition>
  </main>
</template>
