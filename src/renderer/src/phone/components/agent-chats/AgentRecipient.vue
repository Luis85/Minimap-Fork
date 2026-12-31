<script setup lang="ts">
import { computed } from 'vue'
import { Check, ChevronDown } from '@lucide/vue'
import UButton from '@nuxt/ui/components/Button.vue'
import UDropdownMenu from '@nuxt/ui/components/DropdownMenu.vue'
import type { InboxContact } from '../../../../../shared/inbox-view'
import { useRemoteText } from '../../composables/use-remote-text'
import { contactLabel } from '../../inbox/agent-chats'
import AgentPortrait from './AgentPortrait.vue'
const props = defineProps<{ contacts: InboxContact[]; recipient: InboxContact | undefined }>()
const emit = defineEmits<{ pick: [address: string] }>()
const t = useRemoteText()
const words = computed(() => t.value.chats.people)
const label = (c: InboxContact) => contactLabel(c, props.contacts)
const items = computed(() =>
  props.contacts.map((contact) => ({
    type: 'checkbox' as const,
    contact,
    label: label(contact),
    checked: contact.address === props.recipient?.address,
    onSelect: () => emit('pick', contact.address)
  }))
)
const name = computed(() => (props.recipient ? label(props.recipient) : words.value.chooseRecipient))
</script>
<template>
  <UDropdownMenu
    :items="items"
    :checked-icon="Check"
    :modal="false"
    :content="{ side: 'top', align: 'start' }"
    :ui="{ content: 'min-w-52 max-w-[calc(100vw-32px)]', item: 'min-h-11' }"
  >
    <UButton
      data-slot="agent-recipient"
      type="button"
      variant="ghost"
      color="neutral"
      class="min-h-11 min-w-11 max-w-full gap-2 rounded-full px-2 text-sm"
      :aria-label="words.changeRecipient + ' · ' + name"
    >
      <AgentPortrait v-if="recipient" :name="recipient.name" :address="recipient.address" small />
      <span class="truncate">{{ name }}</span>
      <ChevronDown class="size-4 shrink-0 text-muted" aria-hidden="true" />
    </UButton>
    <template #item-leading="{ item }"
      ><AgentPortrait :address="item.contact.address" :name="item.contact.name" small
    /></template>
  </UDropdownMenu>
</template>
