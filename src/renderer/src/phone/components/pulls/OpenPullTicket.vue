<script setup lang="ts">
/** Ein Ticket eines geöffneten Pull Requests zum Lesen (remote-control/532); „Zurück“ führt an seine Zeile. */
import { usePhone } from '../../composables/use-phone'
import { usePullTicket } from '../../composables/use-pages'
import { useRemoteText } from '../../composables/use-remote-text'
import DocumentView from '../pages/DocumentView.vue'

const t = useRemoteText()
const { navigation } = usePhone()
const { pull, ticket = '' } = navigation.route.value
/** Bereich und Nummer, wie Tickets überall heißen. */
const name = ticket.replace(/^.*?([^/]+)\/issues\/([^/-]+)[^/]*\.md$/, '$1/$2')
const {
  value: read,
  failed,
  refresh
} = usePullTicket(pull?.id ?? '', ticket, () => {
  const { ticket: _ticket, ...under } = navigation.route.value
  navigation.lost(under, t.value.pulls.progress.ticketGone)
})
</script>

<template>
  <DocumentView :name="name" :read="read" :failed="failed" @back="navigation.closeTicket()" @retry="refresh" />
</template>
