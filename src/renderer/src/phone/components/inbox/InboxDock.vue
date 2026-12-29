<script setup lang="ts">
/** Der untere Rand einer Unterhaltung: antworten, solange eine Frage offen ist, sonst an einen Agenten schreiben. */
import UButton from '@nuxt/ui/components/Button.vue'
import { computed, ref } from 'vue'
import type { InboxMove } from '../../../../../shared/inbox-view'
import type { RemoteInboxChat } from '../../../../../shared/remote/inbox'
import { COMPOSER_PLACES } from '../../composer/composer-places'
import { useConnection } from '../../composables/use-connection'
import { usePhone } from '../../composables/use-phone'
import { useRemoteText } from '../../composables/use-remote-text'
import { answerMove, openQuestion, recipientOf } from '../../inbox/inbox-reply'
import ScreenDock from '../frame/ScreenDock.vue'
import ComposerDock from '../composer/ComposerDock.vue'
import ContactChoice from './ContactChoice.vue'

const props = defineProps<{
  chat: RemoteInboxChat
  locked: boolean
  /** Die gewählte Möglichkeit der offenen Frage. */
  option: string
  move: (move: InboxMove) => Promise<boolean>
}>()
const t = useRemoteText()
const { online, device } = useConnection()
const { navigation, sessions, target } = usePhone()
const { shown: linked } = target
const question = computed(() => openQuestion(props.chat))
const picked = ref('')
const to = computed(
  () => props.chat.contacts.find(({ address }) => address === picked.value) ?? recipientOf(props.chat)
)
/** Antwort und Nachricht haben je einen eigenen Entwurf. */
const at = computed(() => (question.value ? 'talk-question' : 'talk'))
const draft = computed(() => COMPOSER_PLACES[at.value].draft((question.value ?? props.chat.row).id))
const text = computed({
  get: () => sessions.draftOf(draft.value),
  set: (value) => sessions.drafts.set(draft.value, value)
})
const next = computed<InboxMove | undefined>(() => {
  const { id } = props.chat.row
  if (question.value)
    return answerMove(id, question.value, props.option === '' ? undefined : Number(props.option), text.value)
  const body = text.value.trim()
  return to.value && body ? { kind: 'send', chat: id, to: to.value.address, body } : undefined
})
const words = computed(() => {
  if (!question.value) return undefined
  const { decision, options } = question.value.asks
  const note = decision || props.option !== ''
  return {
    ...(note ? { empty: t.value.inbox.note } : options.length && { empty: t.value.ownAnswer }),
    ...(decision && { button: t.value.inbox.decide })
  }
})
async function submit(): Promise<void> {
  if (!next.value || props.locked) return
  const key = draft.value
  const sent = text.value
  if (await props.move(next.value)) sessions.clearDraft(key, sent)
}
</script>

<template>
  <!-- Verknüpft schreibt das Feld darunter an die Session; wer hier antworten will, löst sie. -->
  <ScreenDock v-if="linked && question && device.start" choice>
    <UButton @click="target.release">{{ t.reply }}</UButton>
  </ScreenDock>
  <template v-else-if="linked && !chat.row.archived" />
  <ComposerDock
    v-else-if="!device.start"
    model-value=""
    at="talk"
    :allowed="false"
    :ready="false"
    @device="navigation.toSettings"
  />
  <ScreenDock v-else-if="chat.row.archived">
    <p>{{ t.inbox.archived }}</p>
    <UButton
      color="neutral"
      variant="outline"
      :disabled="locked || !online"
      @click="move({ kind: 'archive', chat: chat.row.id, on: false })"
      >{{ t.inbox.reopen }}</UButton
    >
  </ScreenDock>
  <ScreenDock v-else-if="!question && !to">
    <p>{{ t.inbox.noAgent }}</p>
    <UButton color="neutral" variant="outline" @click="navigation.openAgents()">{{ t.agents.title }}</UButton>
  </ScreenDock>
  <ComposerDock
    v-else
    :key="draft"
    v-model="text"
    :at="at"
    :words="words"
    :ready="!!next && online"
    :locked="locked"
    @send="submit"
  >
    <template v-if="to && chat.contacts.length > 1" #contact>
      <ContactChoice :contacts="chat.contacts" :to="to" :usual="recipientOf(chat)" @pick="picked = $event" />
    </template>
  </ComposerDock>
</template>
