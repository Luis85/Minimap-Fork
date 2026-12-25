<script setup lang="ts">
/**
 * Der Stapel dieses Rechners unter den Autopiloten (workflows/90): was er beansprucht hat, woran er arbeitet und was
 * wartet, in der Reihenfolge der Arbeit, darunter die Ansprüche anderer Rechner. Zeilen anderer Ordner sind nur zu lesen.
 */
import { computed, onMounted, ref } from 'vue'
import { pullRequestClaimTexts } from '../../../../shared/i18n/pull-request-claims'
import { useFollowers } from '../../composables/use-followers'
import { currentLanguage } from '../../composables/use-i18n'
import { useFeatureName, useLaneUntil } from '../../composables/use-lane-until'
import { useFeatureFastlaneOff } from '../../composables/use-mark-switch'
import { useNow } from '../../composables/use-now'
import { usePrMessages } from '../../composables/use-pr-messages'
import type { ForeignRow, StackRow } from '../../pull-requests/stack'
import { stackDetails, titleOf } from '../../pull-requests/stack-lines'
import { useCostsStore } from '../../stores/costs'
import { useDialogsStore } from '../../stores/dialogs'
import { usePullRequestStackStore } from '../../stores/pull-request-stack'
import { usePullRequestsStore } from '../../stores/pull-requests'
import { useWorkflowAutopilotsStore } from '../../stores/workflow-autopilots'
import { formatWhen } from '../../util/format'
import { texts } from '../../workflows/autopilots/texts'
import CostMachineDialog from '../costs/CostMachineDialog.vue'
import AppIcon from '../ui/AppIcon.vue'
import SwitchButton from '../ui/SwitchButton.vue'
import PrStackRow from './PrStackRow.vue'

const SERVICE = 'GitHub'
const store = usePullRequestStackStore()
const autopilots = useWorkflowAutopilotsStore()
const requests = usePullRequestsStore()
const machine = useCostsStore()
const dialogs = useDialogsStore()
const messages = usePrMessages()
const t = computed(() => pullRequestClaimTexts[currentLanguage()])
const words = computed(texts)
const now = useNow()
const until = useLaneUntil()
const featureName = useFeatureName()
const featureOff = useFeatureFastlaneOff()
const renaming = ref(false)

useFollowers([{ follow: () => store.follow() }])
onMounted(() => {
  void machine.loadMachineLabel()
  // Die Titel stehen in der Liste der Pull Requests; das regelmäßige Lesen kennt sie nicht.
  if (!requests.snapshot) void requests.load()
})

const shown = computed(() => !!autopilots.github || store.stack.rows.length > 0 || store.stack.others.length > 0)
const nothing = computed(() => {
  const reason = autopilots.github?.reason
  if (reason) return `${SERVICE} · ${t.value.reasons[reason]}`
  return store.read ? t.value.empty : t.value.reading
})
const problem = computed(() => {
  const found = store.problem
  if (!found) return undefined
  const { stale, reasons } = t.value
  if (found.kind === 'fastlane') return `PR ${found.pull} · ${messages.value.pullRequests.errors[found.reason]}`
  return `PR ${found.pull} · ${found.reason === 'stale' ? stale : reasons[found.reason]}`
})
const lineOf = (row: StackRow) => ({
  title: titleOf(row, requests.items, featureName),
  word: words.value.states[row.state],
  details: stackDetails(row, until.value, now.value),
  tone: row.state === 'running' || row.state === 'needs-you' ? (`status-${row.state}` as const) : undefined
})
const foreignLine = (row: ForeignRow) => ({
  title: titleOf(row, requests.items, featureName),
  word: row.claim.machine ?? t.value.unknown,
  details: [row.claim.since !== null && formatWhen(row.claim.since, now.value), !row.own && row.folder].filter(
    (one) => typeof one === 'string'
  )
})
const canMark = ({ own, pull, repository }: StackRow) => own && (pull === undefined || repository !== undefined)

function toggle(row: StackRow, on: boolean) {
  if (row.feature === undefined) void store.setFastlane(row, on)
  else if (!on) void featureOff(row.feature)
}
async function release(row: StackRow | ForeignRow) {
  // Der gezeigte Anspruch: Kommt während der Frage ein neuer, gilt die Antwort nicht für ihn.
  const { claim } = row
  if (!claim) return
  const sure = await dialogs.confirm({
    title: t.value.question(claim.number),
    body: claim.own ? t.value.free : t.value.foreign(claim.machine ?? t.value.unknown),
    action: t.value.release,
    preferCancel: true
  })
  if (sure) await store.release(row, claim)
}
</script>
<template>
  <section v-if="shown" class="stack" aria-labelledby="pr-stack-title">
    <div class="head">
      <h2 id="pr-stack-title">{{ t.stack }}</h2>
      <button
        v-if="machine.machineLabel"
        type="button"
        class="button quiet machine"
        :aria-label="t.renameNamed(machine.machineLabel)"
        @click="renaming = true"
      >
        <AppIcon name="rename" /><span>{{ machine.machineLabel }}</span>
      </button>
    </div>
    <p v-if="problem" class="problem" role="alert">{{ problem }}</p>
    <p v-if="!store.stack.rows.length" class="empty" role="status">{{ nothing }}</p>
    <ol v-else class="rows" aria-labelledby="pr-stack-title">
      <PrStackRow v-for="row in store.stack.rows" :key="row.key" :data-stack="row.key" v-bind="lineOf(row)">
        <SwitchButton
          v-if="canMark(row)"
          :on="row.fastlane"
          :label="t.fastlane"
          :name="row.pull === undefined ? featureName(row) : `PR ${row.pull}`"
          :disabled="store.pending.has(row.key)"
          @toggle="toggle(row, $event)"
        />
        <span v-else-if="row.fastlane" class="word">{{ t.fastlane }}</span>
        <button
          v-if="row.claim && row.own"
          type="button"
          class="button quiet"
          :aria-label="t.releaseNamed(row.claim.number)"
          :disabled="store.pending.has(row.key)"
          @click="release(row)"
        >
          {{ t.release }}
        </button>
      </PrStackRow>
    </ol>
    <template v-if="store.stack.others.length">
      <h2 id="pr-stack-others">{{ t.others }}</h2>
      <ul class="rows" aria-labelledby="pr-stack-others">
        <PrStackRow v-for="row in store.stack.others" :key="row.key" :data-claim="row.key" v-bind="foreignLine(row)">
          <button
            v-if="row.own"
            type="button"
            class="button quiet"
            :aria-label="t.releaseNamed(row.claim.number)"
            :disabled="store.pending.has(row.key)"
            @click="release(row)"
          >
            {{ t.release }}
          </button>
        </PrStackRow>
      </ul>
    </template>
    <CostMachineDialog v-if="renaming" :title="t.machineName" :field="words.name" @close="renaming = false" />
  </section>
</template>
<style scoped>
.stack {
  margin-bottom: 24px;
}
.head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 10px;
}
h2 {
  margin: 0 0 10px;
  font-size: var(--text-l);
}
.head h2 {
  margin: 0;
}
.machine {
  min-width: 0;
}
.machine span {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.empty {
  margin: 0 0 24px;
  color: var(--muted);
}
.problem {
  margin: 0 0 10px;
  color: var(--red);
}
.word {
  color: var(--muted);
  font-size: var(--text-m);
}
.rows {
  margin: 0 0 24px;
  padding: 0;
  list-style: none;
  border: 1px solid var(--line);
  border-radius: var(--radius-l);
  background: var(--surface);
}
</style>
