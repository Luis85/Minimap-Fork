<script setup lang="ts">
/**
 * Eine Bitte prüfen und entscheiden (checks/11): dieselben Rechte und Änderungen wie am Rechner. Freigeben fragt ein
 * zweites Mal. Fehlt Inhalt, geht es nur am Rechner. Was gezeigt ist, bleibt stehen, bis man den neuen Stand holt.
 */
import UButton from '@nuxt/ui/components/Button.vue'
import { computed, ref, shallowRef } from 'vue'
import type { RemoteGrant } from '../../../../../shared/remote/grants'
import { fullyShown } from '../../../../../shared/workflows/grant-requests'
import GrantRequestRights from '../../../components/workflows/grants/GrantRequestRights.vue'
import GrantRequestSources from '../../../components/workflows/grants/GrantRequestSources.vue'
import { useMessages } from '../../../composables/use-i18n'
import { sendGrant, type GrantOutcome } from '../../api/grants'
import { useConnection } from '../../composables/use-connection'
import { usePhone } from '../../composables/use-phone'
import ScreenContent from '../frame/ScreenContent.vue'
import ScreenDock from '../frame/ScreenDock.vue'
import ScreenNotice from '../frame/ScreenNotice.vue'
import ScreenTop from '../frame/ScreenTop.vue'
import ScreenView from '../frame/ScreenView.vue'
import ConfirmDock from '../sessions/ConfirmDock.vue'

const { grants, navigation } = usePhone()
/** So wie sie beim Öffnen dastand. */
const opened = navigation.route.value.grant!
/** Der heutige Stand in der Liste; ohne ihn ist die Bitte nicht mehr offen. */
const { current } = grants
const t = useMessages()
const l = computed(() => t.value.workflows.grants)
const { online, send } = useConnection()
const shown = shallowRef<RemoteGrant>(opened)
const request = computed(() => shown.value.request)
const complete = computed(() => fullyShown(request.value))
const outdated = computed(() => !!current.value && current.value.request.seen !== request.value.seen)
const asking = ref(false)
const busy = ref(false)
const problem = ref<Exclude<GrantOutcome, 'done'>>()
const gone = computed(() => !busy.value && !current.value)
const notice = computed(() => {
  if (gone.value) return l.value.gone
  if (outdated.value) return l.value.outdated
  if (problem.value) return problem.value === 'incomplete' ? l.value.onComputer : l.value.failed
  return complete.value ? '' : l.value.onComputer
})
const locked = computed(() => !online.value || busy.value || gone.value || outdated.value)

function showCurrent(): void {
  if (current.value) shown.value = current.value
  problem.value = undefined
  asking.value = false
}
async function decide(decision: 'grant' | 'decline'): Promise<void> {
  asking.value = false
  busy.value = true
  const outcome = await sendGrant(send, shown.value, decision)
  busy.value = false
  void grants.refresh()
  if (outcome === 'done')
    navigation.lost(navigation.underGrant(), decision === 'grant' ? l.value.approved : l.value.declined)
  else problem.value = outcome
}
</script>

<template>
  <ScreenView>
    <template #header>
      <ScreenTop :title="l.heading(request.name)" whole @back="navigation.closeGrant(opened.request.id)" />
      <ScreenNotice alert :text="notice || undefined">
        <template v-if="outdated" #default>
          <UButton color="neutral" variant="ghost" @click="showCurrent">{{ l.show }}</UButton>
        </template>
      </ScreenNotice>
    </template>
    <ScreenContent tabindex="0" :aria-label="request.name">
      <div class="flex flex-col gap-4 pb-4">
        <p class="m-0 wrap-anywhere">
          {{ l.asks(request.askers.join(', ')) }} · {{ shown.project }}: {{ request.reason }}
        </p>
        <GrantRequestRights :rights="request.rights" />
        <GrantRequestSources :request="request" />
      </div>
    </ScreenContent>
    <template #footer>
      <ConfirmDock
        v-if="asking"
        :question="l.confirm"
        :action="l.confirmYes"
        :locked="locked"
        @confirm="decide('grant')"
        @cancel="asking = false"
      />
      <ScreenDock v-else choice>
        <UButton color="neutral" variant="outline" :disabled="locked" @click="decide('decline')">{{
          l.decline
        }}</UButton>
        <UButton :disabled="locked || !complete" @click="asking = true">{{ l.approve }}</UButton>
      </ScreenDock>
    </template>
  </ScreenView>
</template>
