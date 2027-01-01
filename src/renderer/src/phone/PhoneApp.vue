<script setup lang="ts">
/** Remote Control auf dem Handy: füllt die Regionen des Rahmens mit den Ansichten, die das Register zum Weg nennt. */
import { computed, useTemplateRef } from 'vue'
import PhoneFrame from './components/frame/PhoneFrame.vue'
import ScreenNotice from './components/frame/ScreenNotice.vue'
import ScreenView from './components/frame/ScreenView.vue'
import SwipeHint from './components/frame/SwipeHint.vue'
import ViewPlace from './components/frame/ViewPlace.vue'
import TabBar from './components/navigation/TabBar.vue'
import TopSheet from './components/navigation/TopSheet.vue'
import PairingView from './components/pairing/PairingView.vue'
import ListStart from './components/start/ListStart.vue'
import TargetDock from './components/target/TargetDock.vue'
import { useConnection } from './composables/use-connection'
import { useEdgeSwipe } from './composables/use-edge-swipe'
import { providePhone } from './composables/use-phone'
import { provideReading } from './composables/use-reading'
import { provideTopLine } from './composables/use-top-line'
import { useViews } from './composables/use-views'
import { provideWayBack } from './composables/use-way-back'
import { isAtEnd } from '../sessions/reading'

const frame = useTemplateRef('frame')
const panes = computed(() => frame.value?.panes ?? null)
const { back, over } = provideWayBack()
const { phone, wide, detail, locked, banner, notice, waiting, wayBack, wayForward, reading } = providePhone(panes, over)
const { route, toTab, chatTab } = phone.navigation
const { shown: linked } = phone.target
/** Solange eine Gruppe ihren Namen bekommt, steht unten ihr Feld. */
const { editing } = phone.groups
const { list, detail: open } = useViews(phone)
const { device } = useConnection()
provideReading(panes)
provideTopLine(() => banner.value)
const pull = useEdgeSwipe(panes, { left: () => back() ?? wayBack(), right: wayForward })
</script>

<template>
  <PhoneFrame ref="frame" :wide="wide" :detail="detail" :closed="locked">
    <template #gate><PairingView /></template>
    <template #list>
      <ScreenView>
        <ScreenNotice :text="notice" />
        <component :is="list" />
        <template #footer><ListStart /></template>
      </ScreenView>
    </template>
    <template #view>
      <ViewPlace v-if="open" :key="open.key" :place="reading()" :at-end="isAtEnd"
        ><component :is="open.view"
      /></ViewPlace>
    </template>
    <template v-if="linked && !editing" #foot><TargetDock :key="linked.id" :session="linked" /></template>
    <template #over><TopSheet /><SwipeHint v-if="pull" :pull="pull" /></template>
    <template #navigation>
      <TabBar :chat-tab="chatTab" :tab="route.tab" :waiting="waiting" :offered="device" @select="toTab" />
    </template>
  </PhoneFrame>
</template>
