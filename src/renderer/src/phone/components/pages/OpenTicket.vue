<script setup lang="ts">
/** Ein Ticket, das der Bericht nennt, zum Lesen. */
import { usePageTicket } from '../../composables/use-pages'
import { usePhone } from '../../composables/use-phone'
import { useRemoteText } from '../../composables/use-remote-text'
import DocumentView from './DocumentView.vue'

const t = useRemoteText()
const { navigation } = usePhone()
const { page, ticket = '' } = navigation.route.value
const {
  value: read,
  failed,
  refresh
} = usePageTicket(page?.id ?? '', ticket, () => {
  const { ticket: _ticket, ...under } = navigation.route.value
  navigation.lost(under, t.value.reports.ticketGone)
})
</script>

<template>
  <DocumentView :name="ticket" :read="read" :failed="failed" @back="navigation.closeTicket()" @retry="refresh" />
</template>
