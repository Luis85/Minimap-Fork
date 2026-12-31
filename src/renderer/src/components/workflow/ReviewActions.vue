<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { useDecisionAvailable } from '../../composables/use-decision-available'
import { useReviewActions, type ReviewContext } from '../../composables/use-review-actions'
import { useReviewActionsStore } from '../../stores/review-actions'
import { useMessages } from '../../composables/use-i18n'
import ReviewReceipt from './ReviewReceipt.vue'
import { reviewStand } from '../../workflow/review-actions'
import ReviewDecisionDialog from './ReviewDecisionDialog.vue'

// Der geteilte Reiterkontext enthält auch Navigation für die geführte Prüfung.
defineOptions({ inheritAttrs: false })
const props = defineProps<ReviewContext>()
const store = useReviewActionsStore()
const t = useMessages()
const words = computed(() => t.value.workflow.delivery)
const dialog = ref<'accept' | 'return'>()
const preparing = ref(false)
const inconclusive = ref(false)
const failed = ref(false)
const busy = computed(() => preparing.value || store.busy.has(props.ticket.path))
const receipt = computed(() => store.receipts.get(props.ticket.path))
const available = useDecisionAvailable(() => props.ticket)
watch(
  available,
  (show) => {
    if (show) store.receipts.delete(props.ticket.path)
  },
  { immediate: true }
)
const { running, settling, waiting, slow, settled, drop, offered, quickRequest } = useReviewActions(props)
let gone = false
store.asking = store.missed = undefined
// Nimmt ein neuer Punkt die Leiste samt offener Entscheidung weg, sagt es die Prüfseite (`MissedAccept.vue`).
onBeforeUnmount(() => {
  gone = true
  if (store.asking && !store.receipts.has(store.asking.path)) store.missed = store.asking
  store.asking = undefined
})
const acceptFirst = computed(
  () =>
    props.tab === 'overview' && props.decision.next === 'accept' && !props.notes.notes.some((n) => n.status !== 'done')
)
/** Ein Abschluss ohne Dialog darf nur für den beim Klick sichtbaren Stand gelten. */
async function tryQuick(seen: ReturnType<typeof quickRequest>) {
  const current = quickRequest()
  if (!seen || !current || JSON.stringify(seen) !== JSON.stringify(current)) {
    inconclusive.value = !!seen
    return false
  }
  const saved = await store.quick(seen, reviewStand(props))
  inconclusive.value = !saved
  return saved
}

async function prepareNotes() {
  const notes = props.notes
  let ready = await notes.flush()
  const editing = notes.editor
  if (ready && editing?.existing && editing.existing.kind !== 'draft' && editing.text !== editing.existing.text)
    ready = await notes.save()
  if (ready || !editing) ready = await notes.reload()
  failed.value = !ready
  inconclusive.value = false
  return ready
}
const occupied = () => busy.value || waiting.value || !!dialog.value
/** Der Klick ist entschieden: ohne `next` fertig oder gescheitert, sonst fragt der Dialog. */
function settle(next?: 'accept' | 'return') {
  preparing.value = false
  dialog.value = next
  if (!gone) store.asking = next && { path: props.ticket.path, kind: next }
}
/**
 * Meldet Git den Worktree gerade neu, gilt der Klick weiter und wartet auf den Stand (testarchitektur/113). „Zurückgeben“
 * bleibt dabei frei und löst ihn ab. `false`: abgelöst, oder die Leiste ist fort.
 */
async function standRead() {
  preparing.value = false
  if ((await settled()) === 'dropped') return false
  preparing.value = true
  return true
}
async function accept() {
  if (occupied()) return
  preparing.value = true
  const seen = offered.value
  if (seen) store.asking = { path: props.ticket.path, kind: 'accept' }
  if (!(await prepareNotes())) return settle()
  if (seen && !(await standRead())) return
  settle((await tryQuick(seen)) ? undefined : 'accept')
}
async function giveBack() {
  drop()
  if (occupied()) return
  preparing.value = true
  store.asking = undefined
  settle((await prepareNotes()) ? 'return' : undefined)
}
</script>
<template>
  <ReviewReceipt v-if="receipt" :ticket="ticket" :receipt="receipt" />
  <div v-else-if="available" class="ticket-decisions" :aria-busy="settling">
    <p v-if="failed" role="alert">{{ t.workflow.ticketNotes.error }}</p>
    <span v-if="running">{{ words.running }}</span>
    <span v-if="slow" role="status">{{ t.workflow.quickAccept.reading }}</span>
    <button
      type="button"
      class="button return-ticket"
      :class="{
        primary: (decision.next === 'return' || (decision.next === 'accept' && !acceptFirst)) && tab === 'overview'
      }"
      :disabled="busy"
      @click="giveBack"
    >
      {{ words.giveBack }}
    </button>
    <button
      type="button"
      class="button accept-ticket"
      :class="{ primary: acceptFirst }"
      :disabled="busy || waiting || running"
      @click="accept"
    >
      {{ tab === 'changes' ? words.acceptTicket : t.workflow.review.accept }}
    </button>
  </div>
  <ReviewDecisionDialog
    v-if="dialog"
    :inconclusive="inconclusive"
    :context="props"
    :kind="dialog"
    :running="running"
    @close="settle()"
  />
</template>
<style scoped>
.ticket-decisions,
.decision-result {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 14px;
  padding-block: 12px;
  flex: none;
  overflow-wrap: anywhere;
}
.ticket-decisions {
  justify-content: flex-end;
}
.review-page > .ticket-decisions,
.review-page > .decision-result {
  padding-inline: var(--page-inline);
  border-top: 1px solid var(--line);
}
.decision-result {
  color: var(--muted);
  font-size: var(--text-m);
}
p {
  color: var(--red);
  margin: 0 auto 0 0;
}
</style>
