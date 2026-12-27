<script setup lang="ts">
/** Ein Ticket, das der Bericht nennt, zum Lesen. */
import { usePageTicket } from '../../composables/use-pages'
import { usePhone } from '../../composables/use-phone'
import { useRemoteText } from '../../composables/use-remote-text'
import MessageText from '../chat/MessageText.vue'
import ScreenContent from '../frame/ScreenContent.vue'
import ScreenTop from '../frame/ScreenTop.vue'
import ScreenView from '../frame/ScreenView.vue'
import LoadingState from '../ui/LoadingState.vue'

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
  <ScreenView>
    <template #header>
      <ScreenTop :title="read?.title ?? ticket" long @back="navigation.closeTicket()">
        <span class="truncate">{{ ticket }}</span>
      </ScreenTop>
    </template>
    <ScreenContent chat>
      <LoadingState v-if="!read" :failed="failed" @retry="refresh" />
      <MessageText v-else :text="read.text" />
    </ScreenContent>
  </ScreenView>
</template>
