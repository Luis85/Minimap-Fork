<script setup lang="ts">
/**
 * Der Kopf einer Session: ihr Name, Status und Projekt, rechts der Weg zu ihrem Pull Request. Beim Hauptchat steht statt
 * des Namens sein Projekt zur Wahl, und rechts zweigt ein neuer Chat ab.
 */
import { computed } from 'vue'
import type { RemoteRow } from '../../../../shared/remote'
import type { RemotePull } from '../../../../shared/remote/pulls'
import AppIcon from '../../components/ui/AppIcon.vue'
import NativeProviderMark from '../../components/sessions/NativeProviderMark.vue'
import { sessionStatusWord, statusClass } from '../../sessions/status'
import { useConnection } from '../composables/use-connection'
import type { HomeProject } from '../composables/use-home'
import { useRemoteText } from '../composables/use-remote-text'
import type { Continuation } from '../route'
import { selectValue } from '../select-value'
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
  /** Es gibt noch keinen Verlauf, aus dem etwas abzweigen könnte. */
  blank: boolean
}>()
defineEmits<{
  back: []
  project: [id: string]
  branchOff: [from: Continuation]
  pull: [number: number | undefined, known: RemotePull | undefined]
}>()
const t = useRemoteText()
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
    <span v-if="!home" class="project"><NativeProviderMark :provider="session.provider" />{{ session.project }}</span>
    <template v-if="choices" #pick>
      <select :aria-label="t.project" :value="home?.project" @change="$emit('project', selectValue($event))">
        <option v-for="item in choices" :key="item.id" :value="item.id">{{ item.name }}</option>
      </select>
    </template>
    <template #end>
      <button
        v-if="branchIn !== undefined"
        type="button"
        class="button quiet"
        :disabled="!online || blank"
        @click="$emit('branchOff', { projectId: branchIn })"
      >
        {{ t.branchOff }}
      </button>
      <button
        v-else-if="reference"
        type="button"
        class="button quiet pull"
        :aria-label="[t.pulls.one, reference.reference].filter(Boolean).join(' ')"
        @click="$emit('pull', reference.number, reference.known)"
      >
        <AppIcon name="branch" />{{ reference.reference }}
      </button>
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
</style>
