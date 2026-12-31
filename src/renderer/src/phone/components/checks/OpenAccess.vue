<script setup lang="ts">
/** Ein Agent bittet um Zugriff auf ein Projekt (checks/14): was er danach darf, was beim Menschen bleibt, und die Entscheidung. */
import UButton from '@nuxt/ui/components/Button.vue'
import { computed, ref } from 'vue'
import { accessKey } from '../../checks/check-rows'
import { sendAccess, type OrderOutcome } from '../../api/checks'
import { useConnection } from '../../composables/use-connection'
import { usePhone } from '../../composables/use-phone'
import { useRemoteText } from '../../composables/use-remote-text'
import ScreenContent from '../frame/ScreenContent.vue'
import ScreenDock from '../frame/ScreenDock.vue'
import ScreenNotice from '../frame/ScreenNotice.vue'
import ScreenTop from '../frame/ScreenTop.vue'
import ScreenView from '../frame/ScreenView.vue'
import ConfirmDock from '../sessions/ConfirmDock.vue'

const { navigation, checks } = usePhone()
/** So wie sie beim Öffnen dastand. */
const opened = navigation.route.value.access!
const { name, level, holder, since } = opened.request
const t = useRemoteText()
const l = computed(() => t.value.checks.access)
const { online, send } = useConnection()
const asking = ref(false)
const busy = ref(false)
const problem = ref<Exclude<OrderOutcome, 'done'>>()
const gone = computed(() => !busy.value && !checks.access.value.some((one) => accessKey(one) === accessKey(opened)))
const notice = computed(() => {
  if (gone.value || problem.value === 'gone') return l.value.gone
  return problem.value && t.value.checks.problems[problem.value]
})
const locked = computed(() => !online.value || busy.value || gone.value)

async function decide(decision: 'grant' | 'decline'): Promise<void> {
  asking.value = false
  problem.value = undefined
  busy.value = true
  const order = { project: opened.projectId, holder, since, decision }
  const outcome = await sendAccess(send, decision === 'grant' ? { ...order, confirmed: true } : order)
  if (outcome === 'done')
    navigation.lost({ tab: 'device', checks: true }, decision === 'grant' ? l.value.granted : l.value.declined)
  else problem.value = outcome
  await checks.refresh()
  busy.value = false
}
</script>

<template>
  <ScreenView>
    <template #header>
      <ScreenTop :title="l.title(name)" whole @back="navigation.openChecks(accessKey(opened))">
        <span class="truncate">{{ opened.project }}</span>
      </ScreenTop>
      <ScreenNotice alert :text="notice" />
    </template>
    <ScreenContent tabindex="0" :aria-label="l.title(name)">
      <div class="pb-6">
        <p class="mt-3 mb-0 wrap-anywhere">{{ l.intro(name, opened.project) }} {{ l.term }}</p>
        <h2 class="mt-6 mb-1 text-sm font-semibold text-muted">{{ l.may(name) }}</h2>
        <ul class="m-0 grid gap-2 pl-5">
          <li v-for="right in l.rights[level]" :key="right">{{ right }}</li>
        </ul>
        <h2 class="mt-6 mb-1 text-sm font-semibold text-muted">{{ l.stays }}</h2>
        <ul class="m-0 grid gap-2 pl-5">
          <li v-for="own in l.yours" :key="own">{{ own }}</li>
        </ul>
      </div>
    </ScreenContent>
    <template #footer>
      <ConfirmDock
        v-if="asking"
        :question="l.confirm(name)"
        :action="l.confirmYes"
        :locked="locked"
        @confirm="decide('grant')"
        @cancel="asking = false"
      />
      <ScreenDock v-else choice>
        <UButton color="neutral" variant="outline" :disabled="locked" @click="decide('decline')">{{ t.deny }}</UButton>
        <UButton :disabled="locked" @click="asking = true">{{ l.grant }}</UButton>
      </ScreenDock>
    </template>
  </ScreenView>
</template>
