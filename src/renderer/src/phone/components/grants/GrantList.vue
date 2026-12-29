<script setup lang="ts">
/** Die Bitten um eine Freigabe über der Übersicht der Chats (checks/11), aus allen offenen Projekten. */
import { ShieldQuestionMark } from '@lucide/vue'
import { computed } from 'vue'
import { useMessages } from '../../../composables/use-i18n'
import { usePhone } from '../../composables/use-phone'
import GroupTitle from '../ui/GroupTitle.vue'
import RowButton from '../ui/RowButton.vue'

const { grants, navigation } = usePhone()
const t = useMessages()
const l = computed(() => t.value.workflows.grants)
</script>

<template>
  <section v-if="grants.items.value.length" data-slot="grants" class="-mx-2">
    <GroupTitle>{{ l.title }}</GroupTitle>
    <RowButton
      v-for="grant in grants.items.value"
      :key="grant.request.id"
      :title="grant.request.name"
      :icon="ShieldQuestionMark"
      :row="grant.request.id"
      @click="navigation.openGrant(grant)"
      >{{ l.asks(grant.request.askers.join(', ')) }} · {{ grant.project }}</RowButton
    >
  </section>
</template>
