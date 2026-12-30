<script setup lang="ts">
/**
 * Den Inhalt eines Checks prüfen und freigeben (checks/14), auch ohne die Bitte eines Agenten: dieselben Rechte und
 * Änderungen wie am Rechner und eine zweite Bestätigung. Was gezeigt ist, bleibt stehen, bis man den neuen Stand holt.
 */
import UButton from '@nuxt/ui/components/Button.vue'
import { computed, onScopeDispose, ref, shallowRef } from 'vue'
import type { GrantRequest } from '../../../../../shared/workflows/grant-requests'
import { fullyShown } from '../../../../../shared/workflows/grant-requests'
import GrantRequestRights from '../../../components/workflows/grants/GrantRequestRights.vue'
import GrantRequestSources from '../../../components/workflows/grants/GrantRequestSources.vue'
import { useMessages } from '../../../composables/use-i18n'
import { readCheckContent } from '../../api/checks'
import { useCheckOrder } from '../../composables/use-check-order'
import { useConnection } from '../../composables/use-connection'
import { usePhone } from '../../composables/use-phone'
import { useRemoteText } from '../../composables/use-remote-text'
import ScreenContent from '../frame/ScreenContent.vue'
import ScreenDock from '../frame/ScreenDock.vue'
import ScreenNotice from '../frame/ScreenNotice.vue'
import ScreenTop from '../frame/ScreenTop.vue'
import ScreenView from '../frame/ScreenView.vue'
import ConfirmDock from '../sessions/ConfirmDock.vue'
import LoadingState from '../ui/LoadingState.vue'

const { navigation, checks } = usePhone()
const place = navigation.route.value.check!
const t = useRemoteText()
const messages = useMessages()
const l = computed(() => messages.value.workflows.grants)
const { online, send } = useConnection()
const content = shallowRef<GrantRequest>()
const unread = ref<'gone' | 'granted' | 'failed'>()
const asking = ref(false)
const { busy, give, understood, notice: refused } = useCheckOrder(place.project)
const complete = computed(() => !!content.value && fullyShown(content.value))
/** In der Liste steht inzwischen eine andere Fassung. */
const outdated = computed(() => {
  const now = checks.find(place)
  return !!content.value && !!now && now.workflow.version !== content.value.workflow.version
})
const notice = computed(() => {
  if (unread.value === 'granted') return t.value.checks.alreadyApproved
  if (unread.value === 'gone') return t.value.checks.problems.gone
  if (outdated.value) return l.value.outdated
  if (refused.value) return refused.value
  return content.value && !complete.value ? l.value.onComputer : undefined
})
const locked = computed(() => !online.value || busy.value || outdated.value)

const left = new AbortController()
onScopeDispose(() => left.abort())
async function load(): Promise<void> {
  asking.value = false
  unread.value = undefined
  understood()
  const read = await readCheckContent(send, place, left.signal)
  if (left.signal.aborted) return
  if ('content' in read) content.value = read.content
  else unread.value = read.reason === 'gone' || read.reason === 'granted' ? read.reason : 'failed'
}
void load()

async function approve(): Promise<void> {
  asking.value = false
  if (!content.value) return
  const { workflow, seen } = content.value
  if (await give({ name: place.name, workflow }, 'approve', { seen }))
    navigation.lost({ tab: 'device', checks: true, check: place }, l.value.approved)
}
</script>

<template>
  <ScreenView>
    <template #header>
      <ScreenTop :title="l.heading(content?.name ?? place.name)" whole @back="navigation.openCheck(place)" />
      <ScreenNotice alert :text="notice">
        <template v-if="outdated || refused" #default>
          <UButton color="neutral" variant="ghost" :disabled="!online" @click="load">{{ l.show }}</UButton>
        </template>
      </ScreenNotice>
    </template>
    <ScreenContent tabindex="0" :aria-label="content?.name ?? place.name">
      <div v-if="content" class="flex flex-col gap-4 pb-4">
        <GrantRequestRights :rights="content.rights" />
        <GrantRequestSources :request="content" />
      </div>
      <LoadingState
        v-else-if="!unread || unread === 'failed'"
        :text="t.waits.details"
        :failed="unread === 'failed'"
        @retry="load"
      />
    </ScreenContent>
    <template v-if="content" #footer>
      <ConfirmDock
        v-if="asking"
        :question="l.confirm"
        :action="l.confirmYes"
        :locked="locked"
        @confirm="approve"
        @cancel="asking = false"
      />
      <ScreenDock v-else choice>
        <UButton :disabled="locked || !complete" @click="asking = true">{{ l.approve }}</UButton>
      </ScreenDock>
    </template>
  </ScreenView>
</template>
