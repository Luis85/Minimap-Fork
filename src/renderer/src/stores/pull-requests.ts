import { requestClient } from '../pull-requests/client'
import { computed, ref, shallowRef, watch, type Ref } from 'vue'
import { defineStore } from 'pinia'
import { api } from '../app/api'
import { reportError } from '../errors/report-error'
import {
  checksBeforeResend,
  type PrSnapshot,
  type PrAction,
  type PrInspection,
  type PrReason,
  type PrChangeDamage
} from '../../../shared/pull-requests'
import { useEnvironmentStore } from './environment'
import { pendingComparison } from '../pull-requests/edits'
import { active, type Filter } from '../pull-requests/list'

/** Ein eigener Abbruch ist kein Problem. */
const shown = (reason: PrReason) => (reason === 'cancelled' ? undefined : reason)

/** Nur das noch wartende Formular braucht die Bestätigung auch nach einem Wechsel, um seine Eingaben zu erhalten. */
const confirmsDraft = (action: PrAction) =>
  action.kind === 'dependencies' || (action.kind === 'edit' && action.copyPackageTickets === undefined)

export function replyKey(id: string, createdAt: number | undefined) {
  return JSON.stringify(['reply', id, createdAt])
}

export const usePullRequestsStore = defineStore('pull-requests', () => {
  const snapshot = shallowRef<PrSnapshot>()
  const inspection = shallowRef<PrInspection>()
  const items = computed(() => snapshot.value?.items ?? [])
  const lockedBranches = computed(() => snapshot.value?.lockedBranches ?? [])
  const id = ref<string>()
  const creating = ref(false)
  const selected = computed(() => items.value.find((item) => item.id === id.value))
  const loading = ref(false)
  const inspecting = ref(false)
  const saving = ref(false)
  const syncing = ref(false)
  const fetching = ref(false)
  const problem = ref<PrReason>()
  const changeDamage = shallowRef<PrChangeDamage>()
  const selection = ref(0)
  const atHead = { reason: problem, detail: changeDamage }
  let refusal = atHead
  // Auch eine bereits sichtbare Ablehnung gehört nur zum gesendeten Stand. Beim Schließen des Formulars
  // wandert sie in den Detailkopf, während der Abruf noch unterwegs sein kann.
  watch(
    () => snapshot.value?.revision,
    () => {
      const { reason, detail } = changeDamage.value ? atHead : refusal
      refusal = atHead
      if (!detail.value) return
      detail.value = undefined
      reason.value = 'stale'
    },
    { flush: 'sync' }
  )
  // Auch „Zurück“ aus der Anlage wechselt die Auswahl, obwohl in beiden Ansichten die Kennung fehlt.
  watch(
    [id, creating],
    () => {
      selection.value++
      fetching.value = false
      refusal = atHead
      changeDamage.value = undefined
    },
    { flush: 'sync' }
  )
  const inspectionProblem = ref<PrReason>()
  const filter = ref<Filter>('all')
  const query = ref('')
  const context = ref('')
  const grouped = ref(false)
  const sort = ref<'rank' | 'assignee' | 'context' | 'name' | 'stage'>('rank')
  const stage = ref('')
  const assignee = ref('')
  const includeClosed = ref(false)
  const tab = ref<'overview' | 'development' | 'changes' | 'discussion' | 'review' | 'history'>('overview')
  const scroll = ref(0)
  const drafts = ref(new Map<string, string>())
  const ranks = computed(() => new Map(items.value.filter(active).map((p, i) => [p.id, i + 1])))
  let read = 0
  let listed = 0
  let synced = 0
  let inspectionRead = 0
  const environment = useEnvironmentStore()
  const folder = () => (environment.environment === null ? null : environment.environment?.path)
  const notesByFolder = new Map<ReturnType<typeof folder>, Map<string, string>>()
  let visit = 0

  /** Nach einem Wechsel gilt eine alte Antwort auch bei Rückkehr zum selben Ordner nicht mehr. */
  function staysHere() {
    const opened = visit
    return () => visit === opened
  }

  watch(
    folder,
    (next, before) => {
      // Die erste Auskunft zum Ordner kann nach dem ersten Laden der Liste eintreffen.
      if (before === undefined && visit === 0) return
      visit++
      read++
      if (syncing.value) cancel({ read: 'sync' })
      syncing.value = false
      fetching.value = false
      saving.value = false
      loading.value = false
      refusal = atHead
      changeDamage.value = undefined
      problem.value = undefined
      snapshot.value = undefined
      if (id.value === undefined) selection.value++
      showList('')
      tab.value = 'overview'
      if (drafts.value.size) notesByFolder.set(before, drafts.value)
      drafts.value = notesByFolder.get(next) ?? new Map<string, string>()
      notesByFolder.delete(next)
    },
    { flush: 'sync' }
  )

  function cancel(read: Parameters<ReturnType<typeof requestClient>['cancel']>[0]) {
    void requestClient(api)
      .cancel(read)
      .catch((error: unknown) => reportError('Abruf abbrechen', error))
  }
  function clearInspection() {
    if (inspecting.value) cancel({ read: 'inspect', call: inspectionRead })
    inspectionRead++
    inspecting.value = false
    inspection.value = undefined
    inspectionProblem.value = undefined
  }
  /** Beendet den Abruf; der lokale Vergleich, der schon dasteht, bleibt. */
  function cancelInspection() {
    const shown = inspection.value
    clearInspection()
    inspection.value = shown
  }
  /** Was erst das Öffnen zeigt, gilt bis zum nächsten Abgleich auch in der Liste. */
  function learn(target: string, { signals }: PrInspection) {
    const now = snapshot.value
    if (!now || !signals) return
    snapshot.value = {
      ...now,
      items: now.items.map((pr) =>
        pr.id === target && pr.platform ? { ...pr, platform: { ...pr.platform, signals } } : pr
      )
    }
  }
  /** Der Vergleich aus lokalen Commits steht da, bis die Plattform antwortet, und bleibt, wenn sie es nicht tut. */
  async function compareLocally(target: string, version: number) {
    try {
      const reply = await requestClient(api).inspect({ id: target, call: version, local: true })
      if (version === inspectionRead && !inspection.value && 'value' in reply) inspection.value = reply.value
    } catch (error) {
      if (version === inspectionRead) reportError('Lokaler Vergleich', error)
    }
  }
  async function inspect() {
    clearInspection()
    const target = id.value
    if (!target) return
    const version = inspectionRead
    inspecting.value = true
    // Vor der Veröffentlichung fragt Azure DevOps noch nach dem Konto; das kann dauern oder scheitern.
    if (selected.value?.platform ?? snapshot.value?.platform === 'azure-devops') void compareLocally(target, version)
    try {
      const reply = await requestClient(api).inspect({ id: target, call: version })
      if (version !== inspectionRead) return
      if ('reason' in reply) inspectionProblem.value = shown(reply.reason)
      else {
        inspection.value = reply.value
        learn(target, reply.value)
      }
    } catch {
      if (version === inspectionRead) inspectionProblem.value = 'unavailable'
    } finally {
      if (version === inspectionRead) inspecting.value = false
    }
  }
  function holdComparison() {
    const current = snapshot.value
    if (current) snapshot.value = { ...current, items: current.items.map(pendingComparison) }
  }
  async function load() {
    const version = ++read
    const priorSync = synced
    let before = snapshot.value?.revision
    loading.value = true
    problem.value = undefined
    changeDamage.value = undefined
    try {
      let reply = await requestClient(api).list()
      if (version !== read) return
      const current = snapshot.value?.revision
      if (before !== current || priorSync !== synced) {
        // Die frühere Liste vom Stand vor dem eigenen Schreiben ist überholt. Der Abgleich kann
        // dagegen selbst ältere Dateiinhalte enthalten, auch wenn er die Projektsperre hatte.
        if ('reason' in reply || reply.value.revision === current) return
        if (priorSync === synced && reply.value.revision === before) return
        holdComparison()
        before = current
        reply = await requestClient(api).list()
        if (version !== read) return
      }
      if ('reason' in reply) problem.value = reply.reason
      else {
        listed++
        snapshot.value = reply.value
      }
    } catch {
      if (version === read && before === snapshot.value?.revision) problem.value = 'unavailable'
    } finally {
      if (version === read) loading.value = false
    }
  }
  function reread() {
    holdComparison()
    return load()
  }
  /** Sperrt nichts: Während des Abgleichs bleiben alle PRs änderbar. */
  async function sync() {
    if (!snapshot.value || syncing.value) return
    const here = staysHere()
    const priorList = listed
    syncing.value = true
    problem.value = undefined
    changeDamage.value = undefined
    try {
      const reply = await requestClient(api).sync()
      if (!here()) return
      if ('reason' in reply) problem.value = shown(reply.reason)
      else {
        if (priorList !== listed && snapshot.value?.revision !== reply.value.revision) await reread()
        else {
          synced++
          snapshot.value = reply.value
        }
        if (here() && id.value && !inspecting.value) void inspect()
      }
    } catch {
      if (here()) problem.value = 'unavailable'
    } finally {
      if (here()) syncing.value = false
    }
  }
  /** Ein Dateidetail gehört nur zu genau der Akte und dem Prüfstand, für den geschrieben wurde. */
  function showRefusal(
    { reason, damage }: { reason: PrReason; damage?: PrChangeDamage },
    { action, opened, revision }: { action: PrAction; opened: number; revision: number },
    place: Ref<PrReason | undefined> | undefined,
    detail: Ref<PrChangeDamage | undefined>
  ) {
    const target = place ?? problem
    if (reason !== 'damaged' || !damage) {
      target.value = reason
      return
    }
    if (opened !== selection.value || !('id' in action) || action.id !== id.value) return
    // Ein neuer Abruf kann denselben Stand liefern.
    if (revision !== snapshot.value?.revision) target.value = 'stale'
    else {
      refusal = { reason: target, detail }
      detail.value = damage
      if (place !== undefined) place.value = reason
    }
  }

  /** Die Bestätigung gilt dem Entwurf im ursprünglichen Ordner, auch wenn das Formular inzwischen weg ist. */
  function trackReply(action: PrAction) {
    if (action.kind !== 'reply') return
    const notes = items.value.find((pr) => pr.id === action.id)?.notes
    const at = notes?.[action.index]?.createdAt
    if (!notes || at === undefined || notes.some((note, i) => i !== action.index && note.createdAt === at)) return
    const key = replyKey(action.id, at)
    const original = drafts.value
    if (original.get(key) !== action.text) return
    // Auch nach Löschen und erneutem Tippen desselben Textes ist es eine neue Eingabe.
    let edited = false
    const stop = watch(
      () => original.get(key),
      () => {
        edited = true
      },
      { flush: 'sync', once: true }
    )
    return (accepted: boolean) => {
      stop()
      if (accepted && !edited && original.get(key) === action.text) original.delete(key)
    }
  }

  /** `place` nimmt den Grund einer Ablehnung, wo er neben der Bedienung steht (`usePrChange`), sonst der Kopf der Seite. */
  async function change(action: PrAction, place?: Ref<PrReason | undefined>, damage?: Ref<PrChangeDamage | undefined>) {
    if (!snapshot.value || saving.value || loading.value) {
      if (place !== undefined) place.value = snapshot.value ? 'busy' : 'unavailable'
      return false
    }
    const here = staysHere()
    const opened = selection.value
    const { revision } = snapshot.value
    const finishReply = trackReply(action)
    let accepted = false
    const reason = place ?? problem
    const detail = damage ?? changeDamage
    saving.value = true
    detail.value = undefined
    problem.value = undefined
    changeDamage.value = undefined
    try {
      const reply = await requestClient(api).change({ revision, action })
      accepted = 'value' in reply
      if (!here()) return accepted && confirmsDraft(action)
      if ('reason' in reply) {
        showRefusal(reply, { action, opened, revision }, place, detail)
        return false
      }
      // Die Liste kam zuerst. Ihre Dateifassung bleibt sichtbar, bis ein neuer Scan beide Antworten überholt.
      const current = snapshot.value?.revision
      if (revision !== current && current !== reply.value.revision) void reread()
      else snapshot.value = reply.value
      if (id.value && ['merge', 'publish', 'push', 'remote', 'edit', 'dependencies'].includes(action.kind))
        void inspect()
      return true
    } catch {
      if (here()) reason.value = checksBeforeResend(action) ? 'maybe-written' : 'unavailable'
      return false
    } finally {
      finishReply?.(accepted)
      if (here()) saving.value = false
    }
  }
  /** Holt fehlende Commits des offenen PRs mit Git und vergleicht neu. */
  async function fetchCommits() {
    const target = id.value
    if (!target || fetching.value) return
    const here = staysHere()
    const opened = selection.value
    const current = () => here() && opened === selection.value
    fetching.value = true
    try {
      const reply = await requestClient(api).fetchCommits({ id: target })
      if (!current()) return
      if ('reason' in reply) inspectionProblem.value = reply.reason
      else void inspect()
    } catch {
      if (current()) inspectionProblem.value = 'unavailable'
    } finally {
      if (current()) fetching.value = false
    }
  }
  function open(next: string) {
    creating.value = false
    if (id.value === next) {
      tab.value = 'overview'
      return
    }
    tab.value = 'overview'
    id.value = next
    clearInspection()
  }
  function showList(contextId?: string) {
    creating.value = false
    id.value = undefined
    clearInspection()
    if (contextId !== undefined) {
      query.value = ''
      filter.value = 'all'
      stage.value = ''
      assignee.value = ''
      context.value = contextId
      scroll.value = 0
    }
  }
  return {
    staysHere,
    snapshot,
    items,
    lockedBranches,
    selected,
    id,
    loading,
    saving,
    syncing,
    fetching,
    fetchCommits,
    sync,
    cancelSync: () => cancel({ read: 'sync' }),
    cancelInspection,
    inspecting,
    inspection,
    inspectionProblem,
    problem,
    changeDamage,
    selection,
    load,
    change,
    open,
    showList,
    inspect,
    query,
    filter,
    context,
    grouped,
    sort,
    stage,
    assignee,
    includeClosed,
    tab,
    scroll,
    drafts,
    creating,
    ranks
  }
})
