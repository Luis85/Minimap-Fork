<script setup lang="ts">
/** Ein geöffneter Bericht. Eine neue Fassung erscheint von selbst, die Leseposition bleibt. */
import { computed } from 'vue'
import { providePageLinks, usePage } from '../../composables/use-pages'
import { usePhone } from '../../composables/use-phone'
import { useRemoteText } from '../../composables/use-remote-text'
import ScreenContent from '../frame/ScreenContent.vue'
import ScreenTop from '../frame/ScreenTop.vue'
import ScreenView from '../frame/ScreenView.vue'
import LoadingState from '../ui/LoadingState.vue'
import PageReport from './PageReport.vue'
import PageTime from './PageTime.vue'

const t = useRemoteText()
const { navigation } = usePhone()
const opened = navigation.route.value.page
const {
  value: page,
  failed,
  refresh
} = usePage(opened?.id ?? '', () => {
  const { page: _page, ticket: _ticket, ...under } = navigation.route.value
  navigation.lost(under, t.value.reports.gone)
})
const row = computed(() => page.value?.row ?? opened)
providePageLinks(computed(() => page.value?.links ?? {}))
</script>

<template>
  <ScreenView v-if="row">
    <template #header>
      <ScreenTop :title="row.title || t.reports.purpose[row.purpose]" long @back="navigation.closePage()">
        <PageTime :page="row" class="truncate" />
      </ScreenTop>
    </template>
    <ScreenContent>
      <LoadingState v-if="!page" :failed="failed" @retry="refresh" />
      <PageReport v-else-if="page.report" :report="page.report" />
      <p v-else class="empty">{{ t.reports.onComputer }}</p>
    </ScreenContent>
  </ScreenView>
</template>
