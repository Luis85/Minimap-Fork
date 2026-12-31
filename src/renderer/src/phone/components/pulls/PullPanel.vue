<script setup lang="ts">
/** Der Inhalt eines Reiters am Pull Request. Was von der Plattform kommt, lädt für sich oder nennt, warum es fehlt. */
import { computed, ref, watch } from 'vue'
import type { RemotePull, RemotePullView } from '../../../../../shared/remote/pulls'
import { usePrApart } from '../../../composables/use-pr-apart'
import { usePrMessages } from '../../../composables/use-pr-messages'
import { useRemoteText } from '../../composables/use-remote-text'
import { missingParts } from '../../pulls/pull-words'
import type { PullTab } from '../../route'
import LoadingShape from '../ui/LoadingShape.vue'
import PartState from './PartState.vue'
import PullChanges from './PullChanges.vue'
import PullChecks from './PullChecks.vue'
import PullDiscussion from './PullDiscussion.vue'
import PullOverview from './PullOverview.vue'
import PullProjectChecks from './PullProjectChecks.vue'

const props = defineProps<{
  tab: PullTab
  /** Fehlt, bis der Rechner das erste Mal geantwortet hat. */
  answer: RemotePullView | undefined
  row: RemotePull
  noWorktree: boolean
  loading: boolean
  /** Der letzte Versuch brachte keine Antwort. */
  failed: boolean
  /** Ob sich zu roten Prüfungen ein Auftrag vorschlagen lässt; fehlt, wo ihn niemand bekäme. */
  fix: 'ready' | 'waits' | undefined
}>()
defineEmits<{ retry: []; fix: [] }>()
/** Was die Übersicht außer Details und Beschreibung zeigt (`PullOverview.vue`). */
defineSlots<{ notes?(): unknown; sessions?(): unknown; progress?(): unknown; more?(): unknown }>()
const t = useRemoteText()
const messages = usePrMessages()
const view = computed(() => props.answer?.view)
const projectChecks = computed(() => view.value?.projectChecks ?? [])
const projectId = computed(() => props.answer?.projectId)
const checksOpen = computed(() => view.value?.checksOpen ?? false)
const absent = computed(() => !view.value || missingParts(view.value).some((part) => part === props.tab))
/** Die Änderungen kennt der Rechner selbst; alles andere altert. */
const agoMs = computed(() => (props.tab === 'changes' ? undefined : props.answer?.agoMs))
const shownAgo = computed(() => (absent.value ? undefined : agoMs.value))
const reason = computed(() => {
  const { pulls } = t.value
  if (props.failed) return pulls.oneUnread
  const problem = view.value?.problem
  const told = absent.value || agoMs.value !== undefined || props.tab === 'overview'
  return problem && told ? pulls.problem[problem] : undefined
})
/** Was unter der Zeile steht: der Reiter, solange nichts sagt, warum er fehlt, oder das Gerüst, solange er lädt. */
const shown = computed(() => {
  if (!absent.value) return props.tab
  if (reason.value) return undefined
  if (props.loading) return 'loading'
  return view.value && props.tab
})
/** Der Reiter „Änderungen“ hat die Zeile nur, solange etwas fehlt: Er kommt vom Rechner und altert nicht. */
const hasState = computed(() => props.tab !== 'changes' || !!reason.value || shown.value === 'loading')
/** Eben stand hier noch das Gerüst: Dann blendet der Inhalt ein. */
const arrived = ref(false)
watch(shown, (_now, before) => (arrived.value = before === 'loading'))
/** Ältere Fassungen nennen die Plattform nicht: Dann ist es GitHub, wie bei der Nummer. */
const platform = computed(() => props.row.platform ?? 'github')
const waits = computed(() => {
  const name = messages.value.pullRequests.platforms[platform.value]
  const words = t.value.waits
  if (!view.value) return { text: words.details, late: words.late }
  if (props.tab === 'changes') return { text: words.changes, late: words.late }
  const late = agoMs.value === undefined ? words.platformLate(name) : words.platformSlow(name)
  if (absent.value && props.tab !== 'overview') return { text: words[props.tab](name), late }
  return props.row.number === undefined
    ? { text: words.newerHere, late: words.late }
    : { text: words.newer(name), late }
})
/** Prüfungen und Diskussion gibt es nur bei der Plattform; dort weicht nichts ab. */
const apart = usePrApart(() =>
  props.tab === 'overview' || props.tab === 'changes'
    ? { platform: platform.value, apart: view.value?.apart }
    : undefined
)
</script>

<template>
  <PullOverview v-if="tab === 'overview'" :pull="row" :view="view" :no-worktree="noWorktree" :loading="loading">
    <template #notes><slot name="notes" /></template>
    <template #state>
      <PartState
        :ago-ms="shownAgo"
        :absent="absent"
        :reason="reason"
        :waits="loading ? waits : undefined"
        @retry="$emit('retry')"
      />
      <p v-if="apart" data-slot="apart" class="m-0 text-sm wrap-anywhere text-muted" role="status">{{ apart }}</p>
    </template>
    <template #sessions><slot name="sessions" /></template>
    <template #progress><slot name="progress" /></template>
    <template #more><slot name="more" /></template>
  </PullOverview>
  <PartState
    v-else-if="hasState"
    :ago-ms="shownAgo"
    :absent="absent"
    :reason="reason"
    :waits="loading ? waits : undefined"
    @retry="$emit('retry')"
  />
  <!-- Vom Rechner selbst: Sie warten nicht auf die Plattform. -->
  <PullProjectChecks
    v-if="tab === 'checks'"
    :checks="projectChecks"
    :pull="row.id"
    :project="projectId"
    :open="checksOpen"
    :done="!!row.done"
    @changed="$emit('retry')"
  />
  <p
    v-if="apart && tab !== 'overview'"
    data-slot="apart"
    class="mt-3 mb-0 text-sm wrap-anywhere text-muted"
    role="status"
  >
    {{ apart }}
  </p>
  <LoadingShape v-if="shown === 'loading' && tab !== 'overview'" form="rows" />
  <div v-else-if="shown && view && tab !== 'overview'" :class="{ settles: arrived }">
    <PullChanges v-if="shown === 'changes'" :files="view.files" />
    <PullChecks v-else-if="shown === 'checks'" :checks="view.checks" :fix="fix" @fix="$emit('fix')" />
    <PullDiscussion v-else :comments="view.comments" />
  </div>
</template>

<style scoped>
.settles {
  animation: settle 0.35s ease-out;
}

@keyframes settle {
  from {
    opacity: 0.35;
  }
}

@media (prefers-reduced-motion: reduce) {
  .settles {
    animation: none;
  }
}
</style>
