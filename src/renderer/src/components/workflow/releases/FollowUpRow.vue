<script setup lang="ts">
/** Eine Meldung: Kennung, Titel, Typ und Stand als Wort, mit dem Knopf zum Entfernen; ohne Ticket nur die Kennung. */
import { useMessages } from '../../../composables/use-i18n'
import type { FollowUpsView } from '../../../workflow/release-follow-ups'
import AppIcon from '../../ui/AppIcon.vue'
import BoardTicketType from '../BoardTicketType.vue'
import ScopeRow from './ScopeRow.vue'
import ScopeTicketState from './ScopeTicketState.vue'

defineProps<{ row: FollowUpsView['rows'][number] }>()
const emit = defineEmits<{ remove: [] }>()
const t = useMessages()
</script>

<template>
  <ScopeRow v-if="row.found" :reference="row.reference" :title="row.found.title">
    <BoardTicketType class="type" :type="row.found.type" />
    <ScopeTicketState :state="row.found.state" />
    <button
      type="button"
      class="icon-button"
      :aria-label="t.workflow.releases.common.remove(`${row.reference} ${row.found.title}`)"
      @click="emit('remove')"
    >
      <AppIcon name="close" />
    </button>
  </ScopeRow>
  <ScopeRow v-else icon="warning" :title="row.reference">
    <span class="quiet-badge">{{ t.workflow.releases.common.notFound }}</span>
    <button
      type="button"
      class="icon-button"
      :aria-label="t.workflow.releases.common.remove(row.reference)"
      @click="emit('remove')"
    >
      <AppIcon name="close" />
    </button>
  </ScopeRow>
</template>

<style scoped>
.type {
  font-size: var(--text-s);
}

.icon-button .ui-icon {
  width: 14px;
  height: 14px;
}
</style>
