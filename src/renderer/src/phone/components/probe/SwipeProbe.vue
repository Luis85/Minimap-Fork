<script setup lang="ts">
/** Ein langer Chat über der echten Chatliste; er folgt dem Finger (Probe zu remote-control/295). */
import UButton from '@nuxt/ui/components/Button.vue'
import { ref, useTemplateRef } from 'vue'
import { useRemoteText } from '../../composables/use-remote-text'
import { useGlide } from '../../composables/use-glide-probe'
import ChatMessage from '../chat/ChatMessage.vue'
import ScreenContent from '../frame/ScreenContent.vue'
import ScreenTop from '../frame/ScreenTop.vue'
import ScreenView from '../frame/ScreenView.vue'
import SessionList from '../sessions/SessionList.vue'
import RowButton from '../ui/RowButton.vue'

defineEmits<{ close: [] }>()
const t = useRemoteText()
const ms = ref(350)
const share = ref(0.4)
const stage = useTemplateRef('stage')
const upper = useTemplateRef('upper')
const lower = useTemplateRef('lower')
const shade = useTemplateRef('shade')
const { away, frames, glide, start, release } = useGlide(
  () =>
    stage.value && upper.value && lower.value && shade.value
      ? { stage: stage.value, upper: upper.value, lower: lower.value, shade: shade.value }
      : undefined,
  { ms, share }
)
const PART =
  'Der Export schreibt jetzt **UTF-8 mit BOM**, damit Excel Umlaute erkennt.\n\n- Kopfzeile\n- `;` als Trenner\n'
const messages = Array.from({ length: 500 }, (_, at) =>
  at % 2 ? { text: `${at + 1}. ${PART.repeat((at % 5) + 1)}`, author: 'Claude' } : { text: `${at + 1}. Und danach?` }
)
</script>

<template>
  <ScreenView>
    <template #header><ScreenTop :title="t.probe.swipe" @back="$emit('close')" /></template>
    <div
      ref="stage"
      class="relative min-h-0 flex-1 overflow-hidden"
      data-grip
      @touchstart.passive="start"
      @touchend="release"
      @touchcancel="release"
    >
      <div ref="lower" class="absolute inset-0 flex flex-col">
        <div class="flex min-h-0 flex-1 flex-col" inert aria-hidden="true"><SessionList /></div>
        <RowButton v-if="away" :title="t.probe.swipeOpen" @click="glide(false)" />
      </div>
      <div ref="shade" class="pointer-events-none absolute inset-0 bg-black"></div>
      <div ref="upper" class="absolute inset-0 flex flex-col bg-default will-change-transform" :inert="away">
        <UButton class="m-2 self-start" color="neutral" variant="outline" @click="glide(true)">{{ t.back }}</UButton>
        <ScreenContent chat>
          <ChatMessage v-for="(message, at) in messages" :key="at" v-bind="message" />
        </ScreenContent>
      </div>
    </div>
    <template #footer>
      <div class="grid gap-2 px-4 py-2 text-sm">
        <div class="flex items-center gap-2">
          <span class="flex-1">{{ t.probe.duration }}</span>
          <UButton
            v-for="one in [250, 350, 450]"
            :key="one"
            color="neutral"
            :variant="ms === one ? 'solid' : 'outline'"
            :aria-pressed="ms === one"
            @click="ms = one"
            >{{ t.probe.took(one) }}</UButton
          >
        </div>
        <div class="flex items-center gap-2">
          <span class="flex-1">{{ t.probe.threshold }}</span>
          <UButton
            v-for="one in [30, 40, 50]"
            :key="one"
            color="neutral"
            :variant="share === one / 100 ? 'solid' : 'outline'"
            :aria-pressed="share === one / 100"
            @click="share = one / 100"
            >{{ one }} %</UButton
          >
        </div>
        <p class="m-0 min-h-5 text-muted" role="status">
          {{ frames && t.probe.frames(frames.count, frames.slowest, frames.late) }}
        </p>
      </div>
    </template>
  </ScreenView>
</template>
