<script setup lang="ts">
/** Das Eingabefeld unter der Inbox: Die erste Nachricht an einen Agenten beginnt eine Unterhaltung. */
import { computed, ref } from 'vue'
import { Folder } from '@lucide/vue'
import type { InboxProblem } from '../../api/inbox'
import { COMPOSER_PLACES } from '../../composer/composer-places'
import { useConnection } from '../../composables/use-connection'
import { useInboxOrder } from '../../composables/use-inbox-order'
import { usePhone } from '../../composables/use-phone'
import { useRemoteText } from '../../composables/use-remote-text'
import ComposerChoice from '../composer/ComposerChoice.vue'
import ScreenNotice from '../frame/ScreenNotice.vue'
import ComposerDock from '../composer/ComposerDock.vue'
import AgentRecipient from '../agent-chats/AgentRecipient.vue'
import { SHIPPED_AGENT_ADDRESS } from '../../../../../shared/agent-profiles/shipped-agent'

const DRAFT = COMPOSER_PLACES.letter.draft()
const t = useRemoteText()
const { online } = useConnection()
const { navigation, inbox, sessions, project: filter } = usePhone()
const { act, acting } = useInboxOrder()
const problem = ref<InboxProblem>()
const projects = computed(() => (inbox.list.value?.projects ?? []).filter(({ contacts }) => contacts?.length))
const picked = ref({ project: '', to: '' })
const usual = computed(() => projects.value.find(({ name }) => name === filter.value) ?? projects.value[0])
const project = computed(() => projects.value.find(({ id }) => id === picked.value.project) ?? usual.value)
const contacts = computed(() => project.value?.contacts ?? [])
const to = computed(() => {
  if (picked.value.to) return contacts.value.find((c) => c.address === picked.value.to)
  return (
    inbox.preferred(project.value) ??
    contacts.value.find((c) => c.address === SHIPPED_AGENT_ADDRESS) ??
    contacts.value[0]
  )
})
const text = computed({ get: () => sessions.draftOf(DRAFT), set: (value) => sessions.drafts.set(DRAFT, value) })
const ready = computed(() => online.value && !!to.value && !!text.value.trim())

async function submit(): Promise<void> {
  const target = project.value
  const agent = to.value
  if (!target || !agent || acting.value) return
  const sent = text.value
  const body = sent.trim()
  problem.value = undefined
  const { chat, reason } = await act({ kind: 'begin', to: agent.address, body }, target.id)
  problem.value = reason
  if (reason || !chat) return
  sessions.clearDraft(DRAFT, sent)
  picked.value.to = ''
  void inbox.refresh()
  // Wer inzwischen woanders ist, findet sie in der Liste.
  const { tab, inbox: open } = navigation.route.value
  if (tab !== 'inbox' || open) return
  const [title = body] = body.split('\n')
  navigation.openInbox({ id: chat, title, agents: [agent.name], excerpt: title, project: target.name, quietMs: 0 })
}
</script>

<template>
  <template v-if="project">
    <ScreenNotice v-if="!to" alert :text="t.inbox.problem.recipient" />
    <ScreenNotice alert :text="problem && t.inbox.problem[problem]" />
    <ComposerDock v-model="text" at="letter" :ready="ready" :locked="acting" @send="submit">
      <template v-if="projects.length > 1" #project>
        <ComposerChoice
          :label="t.project"
          :value="project.id"
          :shown="project.name"
          :differs="project.id !== usual?.id"
          @pick="picked = { project: $event, to: '' }"
        >
          <template #icon><Folder aria-hidden="true" /></template>
          <option v-for="item in projects" :key="item.id" :value="item.id">{{ item.name }}</option>
        </ComposerChoice>
      </template>
      <template #toolbar>
        <AgentRecipient
          :disabled="acting"
          :contacts="contacts"
          :recipient="to"
          @pick="picked = { project: project.id, to: $event }"
        />
      </template>
    </ComposerDock>
  </template>
</template>
