<script setup lang="ts">
/** Über einem Eingabefeld, das in eine andere Session schreibt, immer zwei Zeilen: Name und Stand der Session, darunter was sie zuletzt sagte. */
import UButton from '@nuxt/ui/components/Button.vue'
import { X } from '@lucide/vue'
import type { RemoteRow } from '../../../../../shared/remote'
import { sessionStatusWord } from '../../../sessions/status'
import { useRemoteText } from '../../composables/use-remote-text'
import { chatLooks } from '../../state-looks'
import StateWord from '../ui/StateWord.vue'

defineProps<{
  title: string
  /** Fehlt, solange er nicht feststeht. */
  status: RemoteRow['status'] | undefined
  line: string
  /** Der Chat lässt sich öffnen. */
  opens: boolean
  /** Die Verknüpfung lässt sich hier lösen. */
  releases?: boolean
  /** Was weiterhilft, wenn sie gerade nichts annimmt. */
  help?: string | undefined
}>()
defineEmits<{ open: []; release: []; help: [] }>()
const t = useRemoteText()
</script>

<template>
  <div data-slot="target" class="flex flex-none items-center px-(--reading-inset,12px) pt-1">
    <button
      type="button"
      data-slot="target-open"
      class="min-h-11 min-w-0 flex-1 cursor-pointer rounded-lg px-1.5 text-left disabled:cursor-default"
      :disabled="!opens"
      @click="$emit('open')"
    >
      <span class="flex items-center gap-2">
        <span class="sr-only">{{ t.target.to }}</span>
        <span data-slot="target-title" class="truncate text-sm font-semibold">{{ title }}</span>
        <!-- Auf dem schmalsten Handy geht der Name vor; den Stand sagt dann auch der Knoten. -->
        <StateWord
          v-if="status"
          :class="help && 'max-[350px]:hidden'"
          :look="chatLooks[status]"
          :text="sessionStatusWord(status)"
        />
      </span>
      <span data-slot="target-line" class="block h-5 truncate text-sm text-muted">{{ line }}</span>
    </button>
    <UButton v-if="help" class="flex-none" variant="soft" @click="$emit('help')">{{ help }}</UButton>
    <UButton
      v-if="releases"
      square
      :icon="X"
      color="neutral"
      variant="ghost"
      :aria-label="t.target.release"
      @click="$emit('release')"
    />
  </div>
</template>
