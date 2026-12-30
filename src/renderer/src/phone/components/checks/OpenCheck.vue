<script setup lang="ts">
/** Ein Check: der letzte Lauf, ob er bei Pull Requests von selbst startet, seine Freigabe und die Läufe davor. */
import { computed, ref } from 'vue'
import { durationWord } from '../../../costs/format'
import { useCheckOrder } from '../../composables/use-check-order'
import { useConnection } from '../../composables/use-connection'
import { usePhone } from '../../composables/use-phone'
import { useRemoteText } from '../../composables/use-remote-text'
import { checkKey } from '../../checks/check-rows'
import ScreenContent from '../frame/ScreenContent.vue'
import ScreenNotice from '../frame/ScreenNotice.vue'
import ScreenTop from '../frame/ScreenTop.vue'
import ScreenView from '../frame/ScreenView.vue'
import LoadingState from '../ui/LoadingState.vue'
import CheckApprovalState from './CheckApprovalState.vue'
import CheckAutomatic from './CheckAutomatic.vue'
import CheckDock from './CheckDock.vue'
import CheckRuns from './CheckRuns.vue'

const { navigation, checks } = usePhone()
const place = navigation.route.value.check!
const t = useRemoteText()
const { online, device } = useConnection()
const { projects, failed, refresh } = checks
const check = computed(() => checks.find(place))
const title = computed(() => check.value?.title ?? place.name)
const project = computed(() => projects.value?.find(({ id }) => id === place.project)?.name)
const { busy, give, notice } = useCheckOrder(place.project)
const switching = ref(false)
const locked = computed(() => !online.value || busy.value)
const fixed = computed(() => locked.value || !device.value.control)
const gone = computed(() => !!projects.value && !check.value)
const alarm = computed(() => (gone.value ? t.value.checks.problems.gone : notice.value))

function order(kind: 'run' | 'switch-on' | 'switch-off' | 'revoke'): void {
  switching.value = false
  if (check.value) void give(check.value, kind)
}
function toggle(on: boolean): void {
  if (on) switching.value = true
  else order('switch-off')
}
</script>

<template>
  <ScreenView>
    <template #header>
      <ScreenTop :title="title" long @back="navigation.openChecks(checkKey(place))">
        <span v-if="project" class="truncate">{{ project }}</span>
      </ScreenTop>
      <ScreenNotice alert :text="alarm" />
    </template>
    <ScreenContent tabindex="0" :aria-label="title">
      <LoadingState v-if="!projects" :text="t.waits.projectChecks" :failed="failed" @retry="refresh" />
      <div v-else-if="check" class="pb-6">
        <CheckRuns :runs="check.runs" latest />
        <p v-if="check.typicalMs !== undefined" class="mt-1 mb-0 text-sm text-muted">
          {{ t.checks.typical(durationWord(check.typicalMs)) }}
        </p>
        <CheckAutomatic :check="check" :locked="fixed" @toggle="toggle" />
        <CheckApprovalState :check="check" :locked="fixed" @revoke="order('revoke')" />
        <CheckRuns :runs="check.runs" />
      </div>
    </ScreenContent>
    <template v-if="check" #footer>
      <CheckDock
        :check="check"
        :switching="switching"
        :locked="locked"
        @switch-on="order('switch-on')"
        @keep="switching = false"
        @run="order('run')"
        @review="navigation.openApproval(place)"
      />
    </template>
  </ScreenView>
</template>
