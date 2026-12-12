<script setup lang="ts">
import { computed } from 'vue'
import { useInboxDelivery } from '../../stores/inbox-delivery'
import { useInboxStore } from '../../stores/inbox'
import { useMessages } from '../../composables/use-i18n'
import { profileOf } from '../../agent-inbox/threads'

const props = defineProps<{ to: string[]; expects: boolean; threadId?: string }>()
const store = useInboxStore()
const delivery = useInboxDelivery()
const t = useMessages()
const paused = computed(
  () =>
    delivery.snapshot.settings.paused || (!!props.threadId && delivery.snapshot.pausedThreads.includes(props.threadId))
)
const profiles = computed(() => props.to.map((id) => profileOf(id, store.recipients)))
const active = computed(() =>
  profiles.value.filter((profile) => !profile || !delivery.snapshot.pausedAgents?.includes(profile.id))
)
const label = computed(() => {
  const words = t.value.inbox.chatWrites
  const state = delivery.snapshot
  if (!props.to.length) return ''
  if (!props.expects) return words.noStart
  if (paused.value) return t.value.inbox.delivery.settings.paused
  const profiles = active.value
  if (!profiles.length) return ''
  const mailbox = profiles.filter((a) => a?.provider === 'mailbox').length
  const automatic = profiles.filter(
    (a) => a?.provider === 'claude-code' && a.activation === 'addressed' && a.capabilityProfile === 'read-only'
  ).length
  const manual = profiles.length - automatic - mailbox
  if (automatic && ['signed-out', 'unavailable'].includes(state.authStatus)) return words.waiting
  if (mailbox === profiles.length) return t.value.inbox.view.mailbox
  return manual || mailbox ? words.starts(automatic, manual, mailbox) : words.activation(automatic)
})
const summary = computed(() => {
  const count = profiles.value.length - active.value.length
  if (!count || !props.expects || paused.value) return label.value
  return [label.value, t.value.inbox.chatWrites.paused(count)].filter(Boolean).join(' · ')
})
</script>
<template><span class="activation">{{ summary }}</span></template>
<style scoped>
.activation {
  margin-inline-end: auto;
  color: var(--muted);
  font-size: var(--text-s);
}
</style>
