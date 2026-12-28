<script setup lang="ts">
/** Eine Gruppe der Inbox mit ihrer Zahl. */
import { usePhone } from '../../composables/use-phone'
import type { inboxGroups } from '../../inbox/inbox-list'
import GroupTitle from '../ui/GroupTitle.vue'
import InboxRow from './InboxRow.vue'

defineProps<{ title: string; group: ReturnType<typeof inboxGroups>[number] }>()
const { navigation, opened } = usePhone()
const { selected } = opened
</script>

<template>
  <section class="-mx-2">
    <GroupTitle :class="{ 'text-warning': group.kind === 'needsYou' }"
      >{{ title }} · {{ group.rows.length }}</GroupTitle
    >
    <ul class="m-0 list-none p-0">
      <li v-for="row in group.rows" :key="row.id">
        <InboxRow :row="row" :aria-current="row.id === selected || undefined" @click="navigation.openInbox(row)" />
      </li>
    </ul>
  </section>
</template>
