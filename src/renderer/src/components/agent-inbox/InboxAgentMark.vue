<script setup lang="ts">
import { avatarInitials } from '../../agent-avatars/image'
import AvatarImage from '../../agent-avatars/AvatarImage.vue'
import { computed } from 'vue'
import { agentMark, providerName } from '../../agent-inbox/profiles'
import { useInboxStore } from '../../stores/inbox'
import { useInboxViewStore } from '../../stores/inbox-view'
import { useMessages } from '../../composables/use-i18n'
const props = defineProps<{ id: string; mailbox: boolean; person?: { name: string; avatar?: string | undefined } }>()
const memory = useInboxViewStore()
const t = useMessages()
const inbox = useInboxStore()
const profile = computed(() => inbox.recipients.find(({ id }) => id === props.id))
const person = computed(() => props.person ?? profile.value)
const fallback = computed(() =>
  person.value ? avatarInitials(person.value.name || props.id) : agentMark(props.id, props.mailbox).symbol
)
const mark = computed(() => memory.preferences.marks?.[props.id])
</script>
<template>
  <span
    class="agent-mark inbox-accent"
    :data-accent="mark?.accent ?? 'neutral'"
    :title="mailbox ? t.inboxProfile.external : providerName(profile?.provider, t)"
    aria-hidden="true"
  >
    <AvatarImage :avatar="person?.avatar ?? profile?.avatar">{{ mark?.symbol ?? fallback }}</AvatarImage>
  </span>
</template>
<style scoped>
.agent-mark {
  margin-inline-end: 6px;
  color: var(--muted);
  background: var(--inset);
  flex-shrink: 0;
  font-size: 0.9em;
  display: inline-grid;
  grid-template: 100% / 100%;
  place-items: center;
  width: 1.95em;
  height: 1.95em;
  border-radius: 50%;
  vertical-align: middle;
  overflow: hidden;
}
</style>
