<script setup lang="ts">
/**
 * Der Kopf einer Session: ihr Name, Status und Projekt, rechts der Weg zu ihrem Pull Request und zur Mindmap ihres
 * Gesprächs. Ganz rechts steht, wie voll der Kontext ist; dahinter liegt mehr zum Chat.
 */
import { computed } from 'vue'
import { GitPullRequest, Network } from '@lucide/vue'
import type { RemoteContext, RemoteRow, RemoteView } from '../../../../../shared/remote'
import type { RemotePull } from '../../../../../shared/remote/pulls'
import { useMessages } from '../../../composables/use-i18n'
import NativeProviderMark from '../../../components/sessions/NativeProviderMark.vue'
import { statusClass } from '../../../sessions/status'
import { useRemoteText } from '../../composables/use-remote-text'
import ContextMeter from './ContextMeter.vue'
import ScreenTop from '../frame/ScreenTop.vue'

const props = defineProps<{
  session: RemoteRow
  status: RemoteRow['status']
  /** Der Status als Wort, bei einer Idee auch, dass sie vollständig ist. */
  word: string
  /** Die offene Frage, nur zum Vorlesen. */
  question: string | undefined
  /** Ihr Pull Request, soweit bekannt. */
  linked: { number: number | undefined; known: RemotePull | undefined; reference: string | undefined } | undefined
  /** So viele andere Chats hat das Gespräch; fehlt, wo es keine Mindmap gibt. */
  others: number | undefined
  /** Der belegte Kontext; fehlt, wo ihn niemand nennt. */
  context: RemoteContext | undefined
  /** Der Chat arbeitet ohne Freigaben; das steht immer da. */
  allowsAll: boolean
  /** Minimap weckt ihn bei Änderungen an einer Datei (remote-control/124), täglich (139) oder bei Ereignissen (138); auch das steht immer da. */
  wakes: [RemoteView['wake'], RemoteView['daily'], RemoteView['events']]
  /** Mehr zum Chat steht darüber. */
  about: boolean
}>()
defineEmits<{
  back: []
  map: []
  about: []
  pull: [number: number | undefined, known: RemotePull | undefined]
}>()
const t = useRemoteText()
const messages = useMessages()
/** Eines davon angehalten zählt mehr als eines, das noch weckt. */
const waking = computed(() => {
  const [file, daily, events] = props.wakes
  if (props.wakes.some((one) => one?.halted)) return t.value.wake.halted
  return file || daily || events?.items.length || events?.again ? t.value.wake.active : undefined
})
</script>

<template>
  <ScreenTop :title="session.title" long @back="$emit('back')">
    <span class="status-label" :class="statusClass(status)" role="status"
      ><span class="status-dot" /><span class="status-word">{{ word }}</span
      ><span v-if="question" class="visually-hidden">: {{ question }}</span></span
    >
    <span v-if="waking" class="truncate">{{ waking }}</span>
    <span v-if="allowsAll" class="truncate">{{ messages.nativeDecision.all }}</span>
    <span v-else-if="!waking" class="project"
      ><NativeProviderMark :provider="session.provider" /><span class="truncate">{{ session.project }}</span></span
    >
    <template #end>
      <button
        v-if="linked"
        type="button"
        class="button pull"
        :aria-label="[t.pulls.one, linked.reference].filter(Boolean).join(' ')"
        @click="$emit('pull', linked.number, linked.known)"
      >
        <GitPullRequest :size="18" aria-hidden="true" />{{ linked.reference }}
      </button>
      <button
        v-if="others !== undefined"
        type="button"
        class="button map"
        :aria-label="t.tree.open(others)"
        @click="$emit('map')"
      >
        <Network :size="18" aria-hidden="true" />{{ others || '' }}
      </button>
      <ContextMeter
        :context="context"
        :measured="session.kind === 'native'"
        :short="!!linked"
        :open="about"
        @show="$emit('about')"
      />
    </template>
  </ScreenTop>
</template>

<style scoped>
.project {
  display: flex;
  align-items: center;
  gap: 5px;
  min-width: 0;
}

.map {
  display: inline-flex;
  gap: 6px;
  align-items: center;
  padding-inline: 12px;
}
</style>
