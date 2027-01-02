<script setup lang="ts">
/** Das Eingabefeld eines Chats, vor „Senden“ mit dem Weg zur Mindmap und links davon „PR erstellen“. Lässt sich im Lauf nichts abschicken, bleibt der Text für danach stehen. */
import { computed } from 'vue'
import { Network } from '@lucide/vue'
import { useMessages } from '../../../composables/use-i18n'
import type { ImageInput } from '../../composables/use-images'
import { useRemoteText } from '../../composables/use-remote-text'
import { useStartDefaults } from '../../composables/use-start-defaults'
import BranchSpot from './BranchSpot.vue'
import PullButton from './PullButton.vue'
import AccessIcon from '../composer/AccessIcon.vue'
import ComposerChoice from '../composer/ComposerChoice.vue'
import ComposerDock from '../composer/ComposerDock.vue'
import WayButton from '../composer/WayButton.vue'

const props = defineProps<{
  writable: boolean
  running: boolean
  /** Die Nachricht wartet am Rechner auf das Ende des Laufs; dann warten auch Anhänge. */
  queues?: boolean
  interruptible: boolean
  locked: boolean
  waits?: boolean
  /** Ob der Chat ohne Freigaben arbeitet; ohne Angabe steht es hier nicht zur Wahl. */
  allowsAll: boolean | undefined
  images?: ImageInput | undefined
  /** Zum Chat lässt sich ein Pull Request anlegen; fehlt, wo es schon einen gibt. */
  pull?: { blocked: boolean; count: number } | undefined
  /** So viele Chats hat sein Gespräch; allein fehlt der Weg zur Mindmap. */
  chats: number
  /** Die Antwort, ab der die Nachricht einen eigenen Chat beginnt; dann geht hier nur das. */
  spot?: string | undefined
}>()
defineEmits<{ send: []; pull: []; map: []; end: []; interrupt: []; 'allow-all': [on: boolean] }>()
const draft = defineModel<string>({ required: true })
const t = useRemoteText()
const messages = useMessages()
const { defaults } = useStartDefaults()
const usual = computed(() => defaults.value.profile === 'allow-all')
const written = computed(() => !!draft.value.trim())
const branching = computed(() => props.spot !== undefined)
const ready = computed(() => (props.writable || branching.value) && written.value)
/** Im Lauf geht hier gar nichts ab, etwa bei einem unbeaufsichtigten Profil: Das steht da, solange jemand schreibt, sonst wirkte das gesperrte „Senden“ kaputt. */
const drafting = computed(() => props.running && !props.writable && !branching.value)
</script>

<template>
  <ComposerDock
    v-model="draft"
    :at="branching ? 'branch' : 'chat'"
    :words="running && writable && !branching ? { empty: t.followUp } : undefined"
    :ready="ready"
    :locked="locked"
    :waits="waits"
    :interruptible="interruptible"
    :images="images"
    :images-wait="running && !queues && !branching"
    @send="$emit('send')"
    @interrupt="$emit('interrupt')"
  >
    <template v-if="chats > 1" #way
      ><WayButton :icon="Network" :label="t.tree.show(chats)" @click="$emit('map')"
    /></template>
    <template v-if="spot !== undefined" #spot><BranchSpot :text="t.tree.at(spot)" ends @end="$emit('end')" /></template>
    <template v-if="drafting" #later><span class="drafting">{{ t.afterwards }}</span></template>
    <template v-if="allowsAll !== undefined" #access>
      <ComposerChoice
        :label="messages.nativeOptions.access"
        :value="allowsAll ? 'all' : 'ask'"
        :shown="allowsAll ? messages.nativeDecision.all : messages.nativeOptions.askFirst"
        :differs="allowsAll !== usual"
        :disabled="locked"
        @pick="$emit('allow-all', $event === 'all')"
      >
        <template #icon><AccessIcon :profile="allowsAll ? 'allow-all' : 'ask-first'" /></template>
        <option value="ask">{{ messages.nativeOptions.askFirst }}</option>
        <option value="all">{{ messages.nativeDecision.all }}</option>
      </ComposerChoice>
    </template>
    <template v-if="pull" #pull><PullButton v-bind="pull" @pull="$emit('pull')" /></template>
  </ComposerDock>
</template>

<style scoped>
.drafting {
  padding: 6px 6px 0;
  color: var(--muted);
  font-size: var(--text-m);
}
</style>
