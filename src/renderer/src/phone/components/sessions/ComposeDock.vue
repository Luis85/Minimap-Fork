<script setup lang="ts">
/** Das Eingabefeld eines Chats, mit „PR erstellen“ neben „Senden“. Lässt sich im Lauf nichts abschicken, bleibt der Text für danach stehen. */
import { computed } from 'vue'
import { ShieldCheck } from '@lucide/vue'
import { useMessages } from '../../../composables/use-i18n'
import type { ImageInput } from '../../composables/use-images'
import { useRemoteText } from '../../composables/use-remote-text'
import BranchSpot from './BranchSpot.vue'
import PullButton from './PullButton.vue'
import ComposerChoice from '../composer/ComposerChoice.vue'
import PhoneComposer from '../composer/PhoneComposer.vue'
import ScreenDock from '../frame/ScreenDock.vue'

const props = defineProps<{
  writable: boolean
  running: boolean
  /** Die Nachricht wartet am Rechner auf das Ende des Laufs; dann warten auch Anhänge. */
  queues?: boolean
  interruptible: boolean
  locked: boolean
  /** Ob der Chat ohne Freigaben arbeitet; ohne Angabe steht es hier nicht zur Wahl. */
  allowsAll: boolean | undefined
  images?: ImageInput | undefined
  /** Aus dem Chat lässt sich ein Pull Request anlegen, oder es gibt ihn schon. */
  pull?: { exists: boolean; number: number | undefined; blocked: boolean } | undefined
  /** Die Antwort, ab der die Nachricht einen eigenen Chat beginnt; dann geht hier nur das. */
  spot?: string | undefined
}>()
defineEmits<{ send: []; pull: []; end: []; interrupt: []; 'allow-all': [on: boolean] }>()
const draft = defineModel<string>({ required: true })
const t = useRemoteText()
const messages = useMessages()
const written = computed(() => !!draft.value.trim())
const branching = computed(() => props.spot !== undefined)
const ready = computed(() => (props.writable || branching.value) && written.value)
/** Im Lauf geht hier gar nichts ab, etwa bei einem unbeaufsichtigten Profil: Das steht da, solange jemand schreibt, sonst wirkte das gesperrte „Senden“ kaputt. */
const drafting = computed(() => props.running && !props.writable && !branching.value)
const hint = computed(() => {
  if (branching.value) return t.value.tree.thought
  return props.running && props.writable ? t.value.followUp : t.value.placeholder
})
</script>

<template>
  <ScreenDock>
    <PhoneComposer
      v-model="draft"
      :label="t.placeholder"
      :placeholder="hint"
      :action="branching ? t.branchOff : undefined"
      :labelled="branching"
      :ready="ready"
      :locked="locked"
      :interruptible="interruptible"
      :images="images"
      :images-wait="running && !queues && !branching"
      rests
      @send="$emit('send')"
      @interrupt="$emit('interrupt')"
    >
      <template v-if="spot !== undefined" #place
        ><BranchSpot :text="t.tree.at(spot)" ends @end="$emit('end')"
      /></template>
      <template v-else-if="drafting" #place><span class="drafting">{{ t.afterwards }}</span></template>
      <template v-if="allowsAll !== undefined || pull" #options>
        <ComposerChoice
          v-if="allowsAll !== undefined"
          :label="messages.nativeOptions.access"
          :value="allowsAll ? 'all' : 'ask'"
          :shown="allowsAll ? messages.nativeDecision.all : messages.nativeOptions.askFirst"
          :disabled="locked"
          class="access"
          @pick="$emit('allow-all', $event === 'all')"
        >
          <template #icon><ShieldCheck aria-hidden="true" /></template>
          <option value="ask">{{ messages.nativeOptions.askFirst }}</option>
          <option value="all">{{ messages.nativeDecision.all }}</option>
        </ComposerChoice>
        <PullButton v-if="pull && !branching" v-bind="pull" @pull="$emit('pull')" />
      </template>
    </PhoneComposer>
  </ScreenDock>
</template>

<style scoped>
.drafting {
  padding: 6px 6px 0;
  color: var(--muted);
  font-size: var(--text-m);
}

.access {
  margin-right: auto;
}

/* „PR erstellen“ steht vor „Senden“ und „Unterbrechen“ (`PullButton.vue`). */
.dock :deep(:is(.send, .interrupt)) {
  order: 2;
}
</style>
