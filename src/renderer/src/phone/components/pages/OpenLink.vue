<script setup lang="ts">
/** Ein Ticket, Feature oder Epic, das der Chat verknüpft hat (remote-control/238) oder nennt (275), zum Lesen. */
import { linkName } from '../../../../../shared/sessions/chat-links'
import { useLinked } from '../../composables/use-pages'
import { usePhone } from '../../composables/use-phone'
import { useRemoteText } from '../../composables/use-remote-text'
import DocumentView from './DocumentView.vue'

const t = useRemoteText()
const { navigation, opened } = usePhone()
const link = navigation.route.value.link!
const {
  value: read,
  failed,
  refresh
} = useLinked(opened.session.value!.id, link, () => {
  const { link: _link, spot: _spot, ...under } = navigation.route.value
  navigation.lost(under, t.value.linked.gone)
})
</script>

<template>
  <DocumentView
    :name="linkName(t.linked.kinds[link.kind], link, read?.title)"
    :read="read"
    :failed="failed"
    @back="navigation.closeLink()"
    @retry="refresh"
  />
</template>
