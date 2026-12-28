<script setup lang="ts">
/** Die Proben am iPhone vor 276, 292 und 295; fällt weg, sobald der Nutzer entschieden hat. */
import UButton from '@nuxt/ui/components/Button.vue'
import { ref, shallowRef } from 'vue'
import { useDomEvent } from '../../../composables/use-dom-event'
import { currentLocale } from '../../../composables/use-i18n'
import { useRemoteText } from '../../composables/use-remote-text'
import { drawPage, readImage, type Drawing } from '../../probe/draw-page'
import ScreenContent from '../frame/ScreenContent.vue'
import ScreenTop from '../frame/ScreenTop.vue'
import ScreenView from '../frame/ScreenView.vue'
import GroupTitle from '../ui/GroupTitle.vue'
import RowButton from '../ui/RowButton.vue'
import SwipeProbe from './SwipeProbe.vue'

defineEmits<{ close: [] }>()
const TARGET = 'https://example.com/'
const t = useRemoteText()
const swiping = ref(false)
const loaded = new Date(performance.timeOrigin).toLocaleTimeString(currentLocale())
const returned = ref(0)
useDomEvent('document', 'visibilitychange', () => void (document.hidden || returned.value++))
// Die Probe vergleicht genau diesen Weg mit dem Link; `api` gibt es am Handy nicht.
// eslint-disable-next-line no-restricted-globals
const openInWindow = () => window.open(TARGET, '_blank', 'noopener,noreferrer')

const captures = 'mediaDevices' in navigator && 'getDisplayMedia' in navigator.mediaDevices
const failed = ref(false)
const drawing = shallowRef<Drawing>()
const real = ref('')
async function attempt(work: () => Promise<void>): Promise<void> {
  failed.value = false
  await work().catch(() => (failed.value = true))
}
const draw = () =>
  attempt(async () => {
    const page = document.querySelector<HTMLElement>('.remote')
    if (page) drawing.value = await drawPage(page)
  })
const capture = () =>
  attempt(async () => {
    const began = performance.now()
    const stream = await navigator.mediaDevices.getDisplayMedia({ video: true })
    const video = document.createElement('video')
    Object.assign(video, { srcObject: stream, muted: true, playsInline: true })
    await video.play()
    const canvas = document.createElement('canvas')
    Object.assign(canvas, { width: video.videoWidth, height: video.videoHeight })
    canvas.getContext('2d')?.drawImage(video, 0, 0)
    stream.getTracks().forEach((track) => track.stop())
    drawing.value = { image: canvas.toDataURL('image/png'), ms: Math.round(performance.now() - began), locked: false }
  })
const compare = (event: Event) =>
  attempt(async () => {
    const file = event.target instanceof HTMLInputElement && event.target.files?.[0]
    if (file) real.value = await readImage(file)
  })
</script>

<template>
  <SwipeProbe v-if="swiping" @close="swiping = false" />
  <ScreenView v-else>
    <template #header><ScreenTop :title="t.probe.title" @back="$emit('close')" /></template>
    <ScreenContent>
      <GroupTitle>{{ t.probe.link }}</GroupTitle>
      <a class="flex min-h-11 items-center" :href="TARGET" rel="noopener noreferrer">{{ t.probe.wayA }}</a>
      <UButton class="min-h-11" color="neutral" variant="outline" @click="openInWindow">{{ t.probe.wayB }}</UButton>
      <p class="text-sm text-muted" role="status">{{ t.probe.loaded(loaded) }} · {{ t.probe.returned(returned) }}</p>

      <GroupTitle>{{ t.probe.shot }}</GroupTitle>
      <p class="m-0">{{ t.probe.capture }}: {{ captures ? t.probe.possible : t.probe.missing }}</p>
      <div class="flex flex-wrap gap-2 py-2">
        <UButton v-if="captures" class="min-h-11" color="neutral" variant="outline" @click="capture">{{
          t.probe.take
        }}</UButton>
        <UButton class="min-h-11" color="neutral" variant="outline" @click="draw">{{ t.probe.draw }}</UButton>
        <label class="flex min-h-11 items-center gap-2"
          >{{ t.probe.compare }} <input class="max-w-44" type="file" accept="image/*" @change="compare"
        /></label>
      </div>
      <p v-if="failed" class="m-0 text-error" role="alert">{{ t.probe.failed }}</p>
      <div v-if="drawing || real" class="grid grid-cols-2 gap-2">
        <figure v-if="drawing" class="m-0">
          <img class="w-full border border-default" :src="drawing.image" alt="" />
          <figcaption class="text-sm">
            {{ t.probe.drawn }} · {{ t.probe.took(drawing.ms)
            }}<template v-if="drawing.locked"> · {{ t.probe.locked }}</template>
          </figcaption>
        </figure>
        <figure v-if="real" class="m-0">
          <img class="w-full border border-default" :src="real" alt="" />
          <figcaption class="text-sm">{{ t.probe.real }}</figcaption>
        </figure>
      </div>

      <GroupTitle>{{ t.probe.swipe }}</GroupTitle>
      <RowButton :title="t.probe.swipeOpen" @click="swiping = true" />
    </ScreenContent>
  </ScreenView>
</template>
