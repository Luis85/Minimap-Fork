<script setup lang="ts">
/** Die Handyseite: Hinweise über allem, die Ansicht, die Navigation. Welche Ansicht zu einer Kennung gehört, steht hier. */
import { computed, ref, inject, nextTick, useTemplateRef, watch, type Component } from 'vue'
import BottomSheet from './parts/BottomSheet.vue'
import type { ViewId } from './map'
import TabBar from './parts/TabBar.vue'
import { imagesKey } from '../../../../src/renderer/src/phone/composables/use-images'
import { useSwipe } from './gestures'
import LinkedSession from './parts/LinkedSession.vue'
import { look } from './review'
import { views } from './map'
import { back, here, jump, linked, missing, s, say, type Place } from './store'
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
import SetupView from './views/SetupView.vue'
import { inSetup, pendingReview } from './first-project'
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
import StudioView from './views/StudioView.vue'
import PreviewView from './views/PreviewView.vue'
import TicketView from './views/TicketView.vue'
import WatcherForm from './views/WatcherForm.vue'
import WatcherList from './views/WatcherList.vue'

defineEmits<{ examples: [] }>()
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
  B8: StudioView,
  B9: PreviewView,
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
const studioPreview = computed(() => here.value.view === 'B9' && !missing.value)
const gate = computed(() => inSetup.value || here.value.view[0] === 'Z')

const note = computed(() => look(inSetup.value ? 'R0' : here.value.view))
const surface = useTemplateRef<HTMLElement>('surface')
const callers = new WeakMap<Place, string>()
let interacted = false
function markCaller(event: MouseEvent) {
  interacted = true
  const button = event.target instanceof Element && event.target.closest('button')
  if (!button) return
  const name = button.dataset['return'] || button.getAttribute('aria-label') || button.textContent?.trim()
  if (name) callers.set(here.value, name)
}

/** Nach „Zurück“ wieder zur auslösenden Zeile. Beim nächsten Chat direkt zur Aufgabe. */
watch(here, async (place, previous) => {
  if (place.view === 'C8' || !interacted) return
  await nextTick()
  const root = surface.value
  if (!root || here.value !== place || document.querySelector('dialog[open], [role="dialog"][data-state="open"]')) return
  const name = callers.get(place)
  const caller =
    name &&
    [...root.querySelectorAll('button')].find(
      (item) => !item.disabled && (item.dataset['return'] || item.getAttribute('aria-label') || item.textContent?.trim()) === name
    )
  const task = place.view === 'C3' && previous.view === 'C3' && root.querySelector<HTMLElement>('[data-question]')
  const source =
    place.evidence ?? (place.view === 'C3' && pendingReview.value && pendingReview.value.chat === place.id ? 'goal' : undefined)
  const evidence = source && root.querySelector<HTMLElement>('[data-evidence="' + source + '"]')
  const newNote = previous.preview?.trial === place.id && place.view === 'B6' && place.evidence === 'observation' && evidence
  if (newNote) delete place.evidence
  const target = newNote || caller || evidence || task || root.querySelector<HTMLElement>('h1')
  if (!target) return
  if (target.tagName.startsWith('H') || target === evidence) target.tabIndex = -1
  target.focus({ preventScroll: true })
  if (target === evidence) target.scrollIntoView({ block: 'start' })
  else if (caller || task) target.scrollIntoView({ block: 'nearest' })
  else root.scrollTop = 0
})

const swipe = useSwipe()
const attachments = inject(imagesKey)
const warning = ref(false)
const dismissed = ref(false)
watch(
  () => s.is.offline,
  () => {
    dismissed.value = false
    s.toast = undefined
  }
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
  const id = here.value.id
  s.reloadedDraft = id && !s.is.offline && s.drafts[id]?.trim() ? id : undefined
  s.is.newVersion = false
  say('Neue Fassung geladen. Du bist an derselben Stelle.')
}
</script>

<template>
  <main
    id="phone"
    v-on="swipe"
    class="relative flex h-full flex-col overflow-hidden bg-default pt-[env(safe-area-inset-top)] text-[length:var(--phone-text)] text-default [transform:translateZ(0)]"
  >
    <div ref="surface" class="surface relative flex min-h-0 flex-1 flex-col overflow-y-auto" @click.capture="markCaller">
      <div v-if="!gate && ((s.is.offline && !dismissed) || s.is.newVersion)" class="notices shrink-0 overflow-y-auto">
        <div v-if="s.is.offline && !dismissed" class="flex items-center gap-2 bg-warning/10 pl-3 pr-1 text-sm text-warning">
          <UIcon name="i-lucide-wifi-off" class="size-5 shrink-0" />
          <p role="status" class="min-w-0 flex-1"><strong>Getrennt</strong> · Stand 09:12 Uhr</p>
          <UButton
            aria-label="Verbindungshinweis schließen"
            color="warning"
            variant="ghost"
            square
            icon="i-lucide-x"
            @click="dismissed = true"
          />
        </div>
        <div v-if="s.is.newVersion" class="flex items-center gap-1 bg-primary/10 pl-3 pr-1 text-sm text-primary">
          <p class="min-w-0 flex-1 font-semibold">Neue Fassung</p>
          <UButton size="sm" variant="soft" @click="reload">Neu laden</UButton>
          <UButton aria-label="Updatehinweis schließen" variant="ghost" square icon="i-lucide-x" @click="s.is.newVersion = false" />
        </div>
      </div>
      <aside
        v-if="!missing && (note?.hint || note?.next)"
        aria-label="Seitenhinweis"
        class="max-h-[22dvh] shrink-0 overflow-y-auto bg-primary/10 px-4 py-2 text-sm wrap-anywhere"
      >
        <p v-if="note.hint">{{ note.hint }}</p>
        <UButton v-if="note.next" variant="link" class="px-0" trailing-icon="i-lucide-arrow-right" @click="jump(note.next!)">{{
          views[note.next].name
        }}</UButton>
      </aside>
      <SetupView v-if="inSetup" @examples="$emit('examples')" />
      <UEmpty
        v-else-if="missing"
        :as="{ title: 'h1' }"
        class="m-auto"
        title="Nicht mehr verfügbar"
        description="Prüfe das Projekt oder öffne die Liste erneut."
        :actions="[{ label: 'Zurück', onClick: back }]"
      />
      <component v-else :is="screens[here.view]" :key="key" />
      <LinkedSession v-if="linked && !gate && !missing" :key="linked.id" :chat="linked" />
    </div>
    <div role="status" aria-atomic="true" class="shrink-0">
      <p
        v-if="s.toast && !gate"
        class="max-h-[max(14dvh,calc(3lh+16px))] overflow-y-auto bg-accented px-3 py-2 text-center text-sm"
      >
        {{ s.toast }}
      </p>
    </div>
    <TabBar v-if="!gate && !studioPreview" />
    <BottomSheet
      v-model:open="warning"
      title="Trotzdem neu laden?"
      description="Bilder und Dateien gehen beim Neuladen verloren. Dein Text bleibt."
    >
      <div class="grid gap-2">
        <UButton block color="neutral" variant="outline" @click="warning = false">Abbrechen</UButton>
        <UButton block color="warning" @click="reload">Trotzdem neu laden</UButton>
      </div>
    </BottomSheet>
  </main>
</template>
