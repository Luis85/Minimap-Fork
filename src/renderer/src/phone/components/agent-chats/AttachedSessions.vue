<script setup lang="ts">
/** Die Sessions, die jemand an diesen Agenten gehängt hat (remote-control/535): öffnen, lösen und weitere anhängen. */
import UButton from '@nuxt/ui/components/Button.vue'
import { Link2, Unlink } from '@lucide/vue'
import { nextTick, ref, useId } from 'vue'
import type { InboxContact } from '../../../../../shared/inbox-view'
import { useConnection } from '../../composables/use-connection'
import { usePhone } from '../../composables/use-phone'
import { useRemoteText } from '../../composables/use-remote-text'
import { contactLabel, type ChatProject } from '../../inbox/agent-chats'
import type { ChatTree } from '../../sessions/tree'
import SessionRow from '../sessions/SessionRow.vue'
import AttachSheet from './AttachSheet.vue'

const props = defineProps<{ project: ChatProject; agent: InboxContact; trees: readonly ChatTree[] }>()
const { navigation, owners } = usePhone()
const { underway } = owners
const { device, online } = useConnection()
const t = useRemoteText()
const choosing = ref(false)
/** Für Vorleser: was gerade geschah. */
const said = ref('')

const spot = useId()
/** Was den Fokus hatte, gibt es nicht mehr. */
async function backToButton(): Promise<void> {
  await nextTick()
  document.getElementById(spot)?.focus({ preventScroll: true })
}
async function close(): Promise<void> {
  choosing.value = false
  await backToButton()
}
async function attached(count: number): Promise<void> {
  said.value = t.value.owners.attachedMany(count, contactLabel(props.agent, props.project.contacts ?? []))
  await close()
}
async function release(tree: ChatTree): Promise<void> {
  if (!(await owners.release(tree))) return
  said.value = t.value.owners.released(tree.root.title)
  await backToButton()
}
</script>

<template>
  <div v-for="tree in trees" :key="tree.root.id" class="-mx-2 flex min-w-0 items-center">
    <SessionRow
      class="flex-1"
      :row="tree.root"
      :without="['project']"
      @open="navigation.go({ tab: 'chats', session: tree.root })"
    />
    <UButton
      v-if="device.control"
      class="flex-none"
      :icon="Unlink"
      color="neutral"
      variant="ghost"
      square
      :disabled="underway || !online"
      :aria-label="t.owners.releaseOne(tree.root.title)"
      @click="release(tree)"
    />
  </div>
  <UButton v-if="device.control" :id="spot" class="my-1 -ml-2" :icon="Link2" variant="ghost" @click="choosing = true">{{
    t.owners.choose
  }}</UButton>
  <span class="visually-hidden" role="status">{{ said }}</span>
  <AttachSheet v-if="choosing" :project="project" :agent="agent" @close="close" @done="attached" />
</template>
