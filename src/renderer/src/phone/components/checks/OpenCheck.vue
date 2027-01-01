<script setup lang="ts">
/** Ein Check: der letzte Lauf, ob er bei Pull Requests von selbst startet, seine Freigabe und die Läufe davor. */
import { computed } from 'vue'
import type { CheckVerdict } from '../../../../../shared/remote/checks'
import { durationWord } from '../../../costs/format'
import { useCheckAutomatic } from '../../composables/use-check-automatic'
import { useCheckOrder } from '../../composables/use-check-order'
import { useConnection } from '../../composables/use-connection'
import { usePhone } from '../../composables/use-phone'
import { useRemoteText } from '../../composables/use-remote-text'
import ScreenContent from '../frame/ScreenContent.vue'
import ScreenNotice from '../frame/ScreenNotice.vue'
import ScreenTop from '../frame/ScreenTop.vue'
import ScreenView from '../frame/ScreenView.vue'
import LoadingState from '../ui/LoadingState.vue'
import CheckApprovalState from './CheckApprovalState.vue'
import CheckAutomatic from './CheckAutomatic.vue'
import CheckDock from './CheckDock.vue'
import CheckRuns from './CheckRuns.vue'
import CheckToJudge from './CheckToJudge.vue'
import JudgeDock from './JudgeDock.vue'

const { navigation, checks } = usePhone()
const place = navigation.route.value.check!
const t = useRemoteText()
const { online, device } = useConnection()
const { projects, failed, refresh } = checks
const loaded = computed(() => checks.listed(place) !== undefined)
const ofPull = place.pull !== undefined
const check = computed(() => checks.find(place))
const title = computed(() => check.value?.title ?? place.name)
/** Wozu er gehört: das Projekt, oder bei einem eigenen der Titel der Arbeit. */
const owner = computed(() =>
  ofPull ? navigation.route.value.pull?.title : projects.value?.find(({ id }) => id === place.project)?.name
)
const { busy, give, notice } = useCheckOrder(place)
const { events, asked, toggle, pick, confirm, keep } = useCheckAutomatic(() => check.value, give)
const locked = computed(() => !online.value || busy.value)
/** Der jüngste Lauf, der auf das Urteil wartet. */
const ask = computed(() => check.value?.asks[0])
const fixed = computed(() => locked.value || !device.value.control)
const gone = computed(() => loaded.value && !check.value)
const alarm = computed(() => (gone.value ? t.value.checks.problems.gone : notice.value))

function order(kind: 'run' | 'revoke'): void {
  if (check.value) void give(check.value, kind)
}

function judge(verdict: CheckVerdict): void {
  if (check.value) void give(check.value, 'judge', { verdict })
}
</script>

<template>
  <ScreenView>
    <template #header>
      <ScreenTop :title="title" long @back="navigation.closeCheck(place)">
        <span v-if="owner" class="truncate">{{ owner }}</span>
      </ScreenTop>
      <ScreenNotice alert :text="alarm" />
    </template>
    <ScreenContent tabindex="0" :aria-label="title">
      <LoadingState v-if="!loaded" :text="t.waits.projectChecks" :failed="failed" @retry="refresh" />
      <p v-else-if="check?.document" class="mt-4 mb-6 wrap-anywhere" data-slot="document">
        <code>{{ check.document }}</code><small class="mt-1 block text-muted">{{ t.checks.document.where }}</small>
      </p>
      <div v-else-if="check" class="pb-6">
        <CheckRuns :runs="check.runs" :manual="!!check.confirm" latest />
        <CheckToJudge v-if="check.confirm" :text="check.confirm" :ask="ask" />
        <p v-if="check.typicalMs !== undefined" class="mt-1 mb-0 text-sm text-muted">
          {{ t.checks.typical(durationWord(check.typicalMs)) }}
        </p>
        <CheckAutomatic v-if="!ofPull" :check="check" :events="events" :locked="fixed" @toggle="toggle" @pick="pick" />
        <CheckApprovalState :check="check" :locked="fixed" @revoke="order('revoke')" />
        <CheckRuns :runs="check.runs" :manual="!!check.confirm" />
      </div>
    </ScreenContent>
    <template v-if="check" #footer>
      <JudgeDock v-if="ask && device.control && !asked" :key="ask.run" :run="ask.run" :locked="locked" @judge="judge" />
      <CheckDock
        v-else
        :check="check"
        :of-pull="ofPull"
        :asked="asked"
        :locked="locked"
        @switch-on="confirm"
        @keep="keep"
        @run="order('run')"
        @review="navigation.openApproval(place)"
      />
    </template>
  </ScreenView>
</template>
