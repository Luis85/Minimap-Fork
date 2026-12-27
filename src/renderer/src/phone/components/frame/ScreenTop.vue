<script setup lang="ts">
/**
 * Die Titelleiste jeder Ansicht: links zurück, daneben der Name mit seinem Stand, rechts höchstens zwei Aktionen.
 * Beim Öffnen geht der Fokus auf den Namen.
 */
import UButton from '@nuxt/ui/components/Button.vue'
import { ArrowLeft } from '@lucide/vue'
import { onMounted, useTemplateRef } from 'vue'
import { offerWayBack } from '../../composables/use-way-back'
import { useRemoteText } from '../../composables/use-remote-text'

const props = defineProps<{
  title: string
  /** Der Reiter selbst: nichts, wohin es zurückginge. */
  root?: boolean
  /** Der Name darf auch über seinem Stand zwei Zeilen haben. */
  long?: boolean
}>()
const emit = defineEmits<{ back: [] }>()
const slots = defineSlots<{ default?(): unknown; end?(): unknown }>()
const t = useRemoteText()
const heading = useTemplateRef('heading')
if (!props.root) offerWayBack(() => emit('back'))
// Der Reiter selbst öffnet sich nicht: Beim Laden der Seite bleibt der Fokus, wo er ist.
onMounted(() => props.root || heading.value?.focus())
</script>

<template>
  <header
    class="flex min-h-14 flex-none items-center gap-1 border-b border-default px-2 py-1.5 short:min-h-12 short:py-px"
  >
    <UButton
      v-if="!root"
      class="back"
      :icon="ArrowLeft"
      color="neutral"
      variant="ghost"
      square
      :aria-label="t.back"
      @click="$emit('back')"
    />
    <div class="min-w-0 flex-1" :class="{ 'pl-2': root }">
      <h1
        ref="heading"
        tabindex="-1"
        class="m-0 text-lg leading-tight font-bold wrap-anywhere text-highlighted"
        :class="long ? 'line-clamp-2 short:line-clamp-1' : 'line-clamp-1'"
      >
        {{ title }}
      </h1>
      <div v-if="slots.default" class="flex min-w-0 items-center gap-2.5 text-sm whitespace-nowrap text-muted">
        <slot />
      </div>
    </div>
    <!-- Die Aktionen noch nicht umgestellter Ansichten bringen eigene Rahmen mit; im Kopf stehen sie ohne. -->
    <div
      v-if="slots.end"
      class="flex flex-none [&_button]:rounded-full [&_button]:border-0 [&_button]:bg-transparent [&_button]:text-default [&_button:disabled]:text-dimmed [&_button:focus-visible]:-outline-offset-3"
    >
      <slot name="end" />
    </div>
  </header>
</template>
