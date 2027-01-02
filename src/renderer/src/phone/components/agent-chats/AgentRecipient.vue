<script setup lang="ts">
import { composerField, recipientMenu } from '../../composables/use-recipient-menu'
import { computed, nextTick, inject, ref } from 'vue'
import { Check, ChevronDown, Bot } from '@lucide/vue'
import UButton from '@nuxt/ui/components/Button.vue'
import UDropdownMenu from '@nuxt/ui/components/DropdownMenu.vue'
import type { InboxContact } from '../../../../../shared/inbox-view'
import { useRemoteText } from '../../composables/use-remote-text'
import { contactLabel } from '../../inbox/agent-chats'
import AgentPortrait from './AgentPortrait.vue'
const props = defineProps<{
  contacts: InboxContact[]
  recipient: InboxContact | undefined
  fresh?: boolean
  standard?: boolean
  disabled?: boolean
  members?: InboxContact[] | undefined
}>()
const emit = defineEmits<{ pick: [address: string] }>()
const field = inject(composerField, null)
const menu = inject(recipientMenu, ref(false))
const t = useRemoteText()
const words = computed(() => t.value.chats.people)
const label = (c: InboxContact) => contactLabel(c, props.contacts)
const native = computed(() => (props.fresh ? t.value.agents.noAgent : t.value.agents.standard))
const choices = computed<InboxContact[]>(() =>
  props.standard ? [{ address: '', name: native.value }, ...props.contacts] : props.contacts
)
function destination(contact: InboxContact) {
  if (!contact.address || !props.members || props.members.some((c) => c.address === contact.address))
    return label(contact)
  return label(contact) + ' · ' + words.value.main
}
/** Darf er nur lesen, steht es vor dem Senden da (remote-control/504). */
const rights = computed(() => (props.recipient?.readOnly ? t.value.agents.right['read-only'] : undefined))
const items = computed(() =>
  choices.value.map((contact) => ({
    type: 'checkbox' as const,
    contact,
    label: destination(contact),
    checked: contact.address === (props.recipient?.address ?? ''),
    onSelect: () => {
      emit('pick', contact.address)
      void nextTick(() => field?.value?.focus())
    }
  }))
)
const name = computed(() =>
  props.recipient ? label(props.recipient) : props.standard ? native.value : words.value.chooseRecipient
)
</script>
<template>
  <UDropdownMenu
    v-model:open="menu"
    :items="items"
    :checked-icon="Check"
    :modal="false"
    :content="{ side: 'top', align: 'start' }"
    :ui="{ content: 'min-w-52 max-w-[calc(100vw-32px)]', item: 'min-h-11' }"
  >
    <UButton
      :disabled="disabled"
      data-slot="agent-recipient"
      type="button"
      variant="ghost"
      color="neutral"
      class="min-h-11 min-w-11 max-w-full shrink gap-2 rounded-full px-2 text-sm"
      :aria-label="[words.changeRecipient, name, rights].filter(Boolean).join(' · ')"
    >
      <AgentPortrait
        v-if="recipient"
        :name="recipient.name"
        :address="recipient.address"
        :avatar="recipient.avatar"
        small
      />
      <Bot v-else :size="18" aria-hidden="true" />
      <span class="truncate">{{ name }}</span>
      <span v-if="rights" class="shrink-0 text-xs text-muted">{{ rights }}</span>
      <ChevronDown class="size-4 shrink-0 text-muted" aria-hidden="true" />
    </UButton>
    <template #item-leading="{ item }"
      ><Bot v-if="!item.contact.address" :size="18" aria-hidden="true" /><AgentPortrait
        v-else
        :address="item.contact.address"
        :name="item.contact.name"
        :avatar="item.contact.avatar"
        small
    /></template>
  </UDropdownMenu>
</template>
