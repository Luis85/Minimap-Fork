<script setup lang="ts">
/**
 * Der untere Rand mit dem Eingabefeld, an jedem Ort derselbe: Was dort steht, sagt `composer-places.ts`; was zur Wahl
 * steht, gibt der Ort als Slot mit diesem Namen. Ohne das Recht zu starten steht dort der Weg zu den Rechten.
 */
import UButton from '@nuxt/ui/components/Button.vue'
import { computed } from 'vue'
import {
  COMPOSER_PLACES,
  composerWords,
  type ComposerAbove,
  type ComposerBelow,
  type ComposerPlaceName,
  type ComposerWords
} from '../../composer/composer-places'
import type { ImageInput } from '../../composables/use-images'
import { useRemoteText } from '../../composables/use-remote-text'
import ScreenDock from '../frame/ScreenDock.vue'
import TargetChoice from '../target/TargetChoice.vue'
import PhoneComposer from './PhoneComposer.vue'

const props = withDefaults(
  defineProps<{
    at: ComposerPlaceName
    ready: boolean
    locked?: boolean
    allowed?: boolean
    words?: Partial<ComposerWords> | undefined
    images?: ImageInput | undefined
    imagesWait?: boolean
    interruptible?: boolean
    focused?: boolean
  }>(),
  { allowed: true, words: undefined, images: undefined }
)
defineEmits<{ device: []; send: []; interrupt: [] }>()
const slots =
  defineSlots<Partial<Record<ComposerAbove | Exclude<ComposerBelow, 'target'> | 'keys' | 'way', () => unknown>>>()
const text = defineModel<string>({ required: true })
const t = useRemoteText()
const place = computed(() => COMPOSER_PLACES[props.at])
const shown = computed(() => composerWords(props.at, t.value, props.words))
/** Was hier etwas Neues beginnt oder in die Inbox geht, steht fest, solange es unterwegs ist. */
const form = computed(() => props.at === 'form' || place.value.below.some((one) => one === 'target'))
/** Bei jedem Zeichnen gefragt: Ein Slot kommt oft erst mit der Antwort des Rechners, und das meldet Vue nicht. */
const above = () => place.value.above.filter((one) => slots[one])
const below = () => place.value.below.filter((one) => one === 'target' || slots[one])
</script>

<template>
  <ScreenDock v-if="!allowed">
    <p>{{ t.noRight }}</p>
    <UButton color="neutral" variant="outline" @click="$emit('device')">{{ t.toDevice }}</UButton>
  </ScreenDock>
  <ScreenDock v-else :is="form ? 'fieldset' : 'div'" :disabled="(form && locked) || undefined">
    <slot name="keys" />
    <PhoneComposer
      v-model="text"
      :label="shown.name"
      :placeholder="shown.empty"
      :action="shown.button"
      :labelled="!!shown.button"
      :silent="place.button === 'none'"
      :rests="place.rests"
      :ready="ready"
      :locked="locked"
      :focused="focused"
      :images="place.files ? images : undefined"
      :images-wait="imagesWait"
      :interruptible="interruptible"
      @send="$emit('send')"
      @interrupt="$emit('interrupt')"
    >
      <template v-if="slots.way" #way><slot name="way" /></template>
      <template v-if="above().length" #place>
        <slot v-for="one in above()" :key="one" :name="one" />
      </template>
      <template v-if="form || below().length" #options>
        <template v-for="one in below()" :key="one">
          <TargetChoice v-if="one === 'target'" />
          <slot v-else :name="one" />
        </template>
      </template>
    </PhoneComposer>
  </ScreenDock>
</template>
