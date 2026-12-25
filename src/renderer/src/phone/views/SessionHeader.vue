<script setup lang="ts">
/**
 * Der Kopf einer Session: ihr Name, Status und Projekt, rechts der Weg zu ihrem Pull Request. Beim Hauptchat steht statt
 * des Namens sein Projekt zur Wahl, rechts, was aus ihm abzweigte, und der Weg in einen abgezweigten Chat. Ganz rechts steht, wie voll der Kontext ist.
 */
import { GitBranchPlus, GitPullRequest, MessagesSquare } from '@lucide/vue'
import { computed } from 'vue'
import type { RemoteContext, RemoteRow } from '../../../../shared/remote'
import type { RemotePull } from '../../../../shared/remote/pulls'
import AppIcon from '../../components/ui/AppIcon.vue'
import { useMessages } from '../../composables/use-i18n'
import NativeProviderMark from '../../components/sessions/NativeProviderMark.vue'
import { sessionStatusWord, statusClass } from '../../sessions/status'
import { useConnection } from '../composables/use-connection'
import type { HomeProject } from '../composables/use-home'
import { useRemoteText } from '../composables/use-remote-text'
import type { Continuation } from '../route'
import { selectValue } from '../select-value'
import ContextMeter from './ContextMeter.vue'
import ViewHeader from './ViewHeader.vue'

const props = defineProps<{
  session: RemoteRow
  /** Der Hauptchat: sein Projekt und die, zu denen man wechselt. */
  home: { project: string; projects: HomeProject[] } | undefined
  status: RemoteRow['status']
  /** Der Status als Wort, bei einer Idee auch, dass sie vollständig ist. */
  word: string
  /** Die offene Frage, nur zum Vorlesen. */
  question: string | undefined
  /** Ihr Pull Request, soweit bekannt. */
  linked: { number: number | undefined; known: RemotePull | undefined; reference: string | undefined } | undefined
  /** So viele Sessions zweigten aus dem Hauptchat ab. */
  branches: number
  /** Sie stehen gerade da statt des Gesprächs. */
  listed: boolean
  /** Sie zweigte aus dem Hauptchat ab, und der steht noch. */
  branched: boolean
  /** Es gibt noch keinen Verlauf, aus dem etwas abzweigen könnte. */
  blank: boolean
  /** Der belegte Kontext; fehlt, wo ihn niemand nennt. */
  context: RemoteContext | undefined
  /** Der Chat arbeitet ohne Freigaben; das steht immer da. */
  allowsAll: boolean
  /** Seine Zahlen stehen unten da. */
  measuring: boolean
}>()
defineEmits<{
  back: []
  project: [id: string]
  branchOff: [from: Continuation]
  list: []
  origin: []
  measure: []
  pull: [number: number | undefined, known: RemotePull | undefined]
}>()
const t = useRemoteText()
const messages = useMessages()
const { online, device } = useConnection()
const title = computed(() => (props.home ? props.session.project : props.session.title))
/** Die Projekte zur Wahl, wenn es mehr als eines gibt; das Wort dahinter sagt, wo dich etwas braucht. */
const choices = computed(() => {
  const { projects = [] } = props.home ?? {}
  if (projects.length < 2) return undefined
  const waiting = ` · ${sessionStatusWord('needs-you')}`
  return projects.map(({ id, name, waits }) => ({ id, name: waits ? name + waiting : name }))
})
/** Das Projekt, in dem ein neuer Chat abzweigt. */
const branchIn = computed(() => (device.value.start ? props.home?.project : undefined))
const reference = computed(() => (props.home ? undefined : props.linked))
</script>

<template>
  <ViewHeader :title="title" :root="!!home" @back="$emit('back')">
    <span class="status-label" :class="statusClass(status)" role="status"
      ><span class="status-dot" /><span class="status-word">{{ word }}</span
      ><span v-if="question" class="visually-hidden">: {{ question }}</span></span
    >
    <span v-if="allowsAll">{{ messages.nativeDecision.all }}</span>
    <span v-if="!home && !branched && !allowsAll" class="project"
      ><NativeProviderMark :provider="session.provider" />{{ session.project }}</span
    >
    <button v-if="branched" type="button" class="origin" @click="$emit('origin')">
      <AppIcon name="chat" />{{ messages.sidebar.mainChat.from }}
    </button>
    <template v-if="choices" #pick>
      <select :aria-label="t.project" :value="home?.project" @change="$emit('project', selectValue($event))">
        <option v-for="item in choices" :key="item.id" :value="item.id">{{ item.name }}</option>
      </select>
    </template>
    <template #end>
      <button
        v-if="home && branches"
        type="button"
        class="button"
        :aria-label="messages.sidebar.mainChat.branches(branches)"
        :aria-expanded="listed"
        @click="$emit('list')"
      >
        <MessagesSquare :size="18" aria-hidden="true" />{{ branches }}
      </button>
      <button
        v-if="branchIn !== undefined"
        type="button"
        class="icon-button"
        :aria-label="t.branchOff"
        :disabled="!online || blank"
        @click="$emit('branchOff', { projectId: branchIn })"
      >
        <GitBranchPlus :size="18" aria-hidden="true" />
      </button>
      <button
        v-if="reference"
        type="button"
        class="button pull"
        :aria-label="[t.pulls.one, reference.reference].filter(Boolean).join(' ')"
        @click="$emit('pull', reference.number, reference.known)"
      >
        <GitPullRequest :size="18" aria-hidden="true" />{{ reference.reference }}
      </button>
      <ContextMeter
        v-if="context || (branchIn !== undefined && !blank)"
        :context="context"
        :open="measuring"
        @toggle="$emit('measure')"
      />
    </template>
  </ViewHeader>
</template>

<style scoped>
.project {
  display: flex;
  align-items: center;
  gap: 5px;
  overflow: hidden;
  min-width: 0;
  text-overflow: ellipsis;
}

.origin {
  position: relative;
  display: flex;
  flex: none;
  gap: 5px;
  align-items: center;
  padding: 0;
  color: inherit;
  font: inherit;
  background: none;
  border: 0;
  cursor: pointer;
}

/* Die Zeile bleibt niedrig, der Finger trifft trotzdem. */
.origin::after {
  position: absolute;
  inset: -14px -8px;
  content: '';
}

.origin :deep(.ui-icon) {
  width: 15px;
  height: 15px;
}
</style>
