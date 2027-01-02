<script setup lang="ts">
/**
 * Die Titelleiste jeder Ansicht: links zurück, daneben der Name mit seinem Stand, rechts höchstens zwei Aktionen, mit
 * dem Weg zu einer Mindmap (274) oder dem Zuklappen einer Liste (317) drei.
 * Beim Öffnen geht der Fokus auf den Namen. Ein Hinweis zur ganzen Seite steht statt des Stands da (379).
 */
import UButton from '@nuxt/ui/components/Button.vue'
import { ArrowLeft } from '@lucide/vue'
import { computed, onMounted, useTemplateRef } from 'vue'
import { useRemoteText } from '../../composables/use-remote-text'
import { useTitleLine } from '../../composables/use-title-line'
import { offerWayBack } from '../../composables/use-way-back'
import TopLine from './TopLine.vue'

const props = defineProps<{
  title: string
  /** Der Reiter selbst: nichts, wohin es zurückginge. */
  root?: boolean
  /** Der Name darf auch über seinem Stand zwei Zeilen haben. */
  long?: boolean
  /** Der ganze Name steht da, der Kopf wächst mit. */
  whole?: boolean
}>()
const emit = defineEmits<{ back: [] }>()
const slots = defineSlots<{ default?(): unknown; end?(): unknown }>()
const t = useRemoteText()
const heading = useTemplateRef('heading')
const top = useTitleLine()
const line = computed(() => top?.lineOf(!!props.root))
if (!props.root) offerWayBack(() => emit('back'))
// Der Reiter selbst öffnet sich nicht: Beim Laden der Seite bleibt der Fokus, wo er ist.
onMounted(() => props.root || heading.value?.focus())
</script>

<template>
  <header class="flex min-h-14 flex-none items-center gap-1 px-2 py-1.5 short:min-h-12 short:py-px">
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
        :class="!whole && (long ? 'line-clamp-2 short:line-clamp-1' : 'line-clamp-1')"
      >
        {{ title }}
      </h1>
      <div class="relative">
        <div
          v-if="slots.default"
          class="flex min-w-0 items-center gap-2.5 text-sm whitespace-nowrap text-muted"
          :class="{ 'opacity-0': line }"
        >
          <slot />
        </div>
        <TopLine v-if="line" :line="line" @open="top?.open(line)" />
      </div>
    </div>
    <div v-if="slots.end" class="flex flex-none">
      <slot name="end" />
    </div>
  </header>
</template>
