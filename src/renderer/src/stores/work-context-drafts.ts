import { defineStore } from 'pinia'
import { ref, shallowRef } from 'vue'
import type { EntryChange, WorkContextDraftState } from '../../../shared/work-contexts/entries'
import type { WorkContext, WorkContextAccess } from '../../../shared/work-contexts/model'
import { api } from '../app/api'
import { m } from '../composables/use-i18n'
import { createAncestry } from '../work-contexts/ancestry'
import { createConfirmations } from '../work-contexts/confirmations'
import { isConfirmedIn, isIn, withChange, withTitle, type LocalDraft, type Outcome } from '../work-contexts/draft'
import { localDraftOf } from '../work-contexts/editor'
import { useDomEvent } from '../composables/use-dom-event'
import { LEAVE_SAVE_MS } from '../explorer/leave-wait'
import { useEditingStore } from './editing'
import { useWorkContextsStore } from './work-contexts'

type Problem = Exclude<WorkContextAccess<WorkContext>, { value: WorkContext }>

export { LEAVE_SAVE_MS }
/** Verzögerung, mit der Eingaben als Entwurf gesichert werden. */
export const DRAFT_DELAY_MS = 300
/** So lange wartet das Sichern auf die Antwort zu einer Bestätigung genau dieses Entwurfs; kürzer als `LEAVE_SAVE_MS`. */
export const CONFIRM_WAIT_MS = 1_000
/** Ausgang offen: Die Änderung kann geschrieben sein, die Antwort fehlt. Dann mit derselben ID abgleichen. */
const UNCERTAIN: readonly string[] = ['storage', 'busy']

/**
 * Nutzerentwürfe zu Arbeitsständen (M15, Ticket 50), getrennt vom bestätigten Inhalt. Eingaben
 * werden verzögert als Entwurf gesichert; eine fremde Änderung berührt keinen Entwurf. Bestätigen
 * führt je Eintrag zusammen. Bleibt der Ausgang offen, sendet die nächste Bestätigung zuerst
 * denselben Vorgang noch einmal: Er wirkt höchstens einmal. Vor dem Schließen des Fensters wird
 * gesichert; gelingt es nicht in `LEAVE_SAVE_MS`, fragt das Fenster: erneut, zurück oder verwerfen.
 * Verwerfen löscht nur die Fassung, die dieses Fenster kennt; eine neuere aus einem anderen bleibt und steht in `newer`.
 */
export const useWorkContextDraftsStore = defineStore('work-context-drafts', () => {
  const contexts = useWorkContextsStore()
  const editing = useEditingStore()
  /** Je Stand der offene Entwurf; unveränderlich und ohne Proxy, damit er so über IPC geht. */
  const drafts = shallowRef<Record<string, LocalDraft>>({})
  /** Stände, deren letzter Entwurf nicht gesichert ist. */
  const unsaved = ref<string[]>([])
  /** Je Stand die gesicherten Entwürfe aller Fenster, zuletzt gelesen (Ticket 53). */
  const storedDrafts = shallowRef<Record<string, WorkContextDraftState[]>>({})
  /** IDs gesicherter Entwürfe, deren neuere Fassung ein Verwerfen dieses Fensters überstand: Der Nutzer entscheidet (118). */
  const newer = ref<string[]>([])
  const timers = new Map<string, ReturnType<typeof setTimeout>>()
  const sent = new Map<string, LocalDraft>()
  /**
   * Je Entwurfs-ID der Sicherungsstand seiner Zeile, den dieses Fenster zuletzt kannte (P1-7). Sicherte
   * inzwischen ein anderes Fenster dieselbe Zeile, antwortet der Bestand `stale`; dann geht dieser
   * Entwurf unter eigener ID weiter und beide bleiben erhalten. `draft` ist, was darin steht.
   */
  const known = new Map<string, { saved: number; draft: LocalDraft }>()
  const ancestry = createAncestry()
  const { inOrder, asRest, asSame, isUpTo, isFrom } = ancestry
  const clicks = createConfirmations(ancestry)
  /** Ein gesicherter Entwurf als offener: Sicherte ihn dieses Fenster selbst so, zählt er wie zuvor. */
  function opened(stored: WorkContextDraftState): LocalDraft {
    const draft = inOrder(localDraftOf(stored))
    const own = known.get(stored.id)
    if (own?.saved === stored.saved) asSame(draft, own.draft)
    known.set(stored.id, { saved: stored.saved, draft })
    return draft
  }
  /** Der Sicherungsstand, den die Bestätigung von `draft` beendet; `undefined`: keiner. */
  function confirmed(draft: LocalDraft): number | undefined {
    const row = known.get(draft.id)
    return row && isUpTo(row.draft, draft) ? row.saved : undefined
  }
  /** Beim Schließen ausdrücklich verworfen: entfällt erst mit dem Ende des Fensters und gilt nur für dieses Schließen. */
  const discarded = new Set<string>()
  /** Widerruft die Zustimmung zum Schließen, sobald danach noch etwas eingegeben wird. */
  let revokeLeave: (() => void) | undefined

  function mark(id: string, saved: boolean) {
    const others = unsaved.value.filter((entry) => entry !== id)
    unsaved.value = saved ? others : [...others, id]
  }
  function draftFor(id: string, base: number): LocalDraft {
    const draft = drafts.value[id] ?? { id: crypto.randomUUID(), base, operationId: crypto.randomUUID(), changes: [] }
    // Läuft noch ein Abgleich mit dieser ID, bekommt der veränderte Entwurf eine eigene.
    return sent.get(id)?.operationId === draft.operationId ? { ...draft, operationId: crypto.randomUUID() } : draft
  }
  function put(id: string, draft: LocalDraft) {
    revokeLeave?.()
    revokeLeave = undefined
    discarded.delete(id)
    drafts.value = { ...drafts.value, [id]: inOrder(draft, drafts.value[id]) }
    mark(id, false)
    clearTimeout(timers.get(id))
    timers.set(
      id,
      setTimeout(() => void persist(id), DRAFT_DELAY_MS)
    )
  }
  function drop(id: string) {
    clicks.cancel(id)
    clearTimeout(timers.get(id))
    const { [id]: _gone, ...rest } = drafts.value
    drafts.value = rest
    mark(id, true)
  }
  /** Der Stand wurde endgültig gelöscht (Ticket 72): Entwurf und gelesene Entwürfe ohne Sichern vergessen. */
  function forget(id: string) {
    const open = drafts.value[id]
    if (open) known.delete(open.id)
    drop(id)
    sent.delete(id)
    discarded.delete(id)
    const { [id]: _gone, ...rest } = storedDrafts.value
    storedDrafts.value = rest
  }

  /** Ändert einen Eintrag im Entwurf, auf der Revision des geöffneten Stands. */
  function change(id: string, base: number, entryChange: EntryChange) {
    put(id, withChange(draftFor(id, base), entryChange, base))
  }
  function rename(id: string, base: number, title: string) {
    put(id, withTitle(draftFor(id, base), title, base))
  }

  /**
   * Je Stand das laufende Sichern: Ein Fenster sichert nacheinander, sonst gabelte es seinen eigenen
   * Entwurf. Ein Sichern ohne Antwort hält das nächste höchstens `LEAVE_SAVE_MS` auf.
   */
  const saving = new Map<string, Promise<boolean>>()
  /** Wartet auf das laufende Sichern, höchstens `LEAVE_SAVE_MS`. */
  async function settled(id: string): Promise<void> {
    const previous = saving.get(id)
    if (previous) await Promise.race([previous, new Promise((resolve) => setTimeout(resolve, LEAVE_SAVE_MS))])
  }
  /** Je Stand die Bestätigung, deren Antwort noch aussteht. */
  const confirming = new Map<string, { draft: LocalDraft; reply: Promise<unknown> }>()
  const isConfirming = (id: string) => {
    const open = confirming.get(id)
    return open !== undefined && open.draft === drafts.value[id]
  }
  /**
   * Ist der offene Entwurf gerade so zur Bestätigung unterwegs, erst die Antwort abwarten: Danach gesichert, stünde er
   * unter neuer ID noch einmal da. Ohne Antwort gilt nach `CONFIRM_WAIT_MS` das Sichern.
   */
  async function answered(id: string): Promise<void> {
    const open = confirming.get(id)
    if (!open || !isConfirming(id)) return
    let timer: ReturnType<typeof setTimeout> | undefined
    await Promise.race([open.reply, new Promise((resolve) => (timer = setTimeout(resolve, CONFIRM_WAIT_MS)))])
    clearTimeout(timer)
    if (confirming.get(id) === open) confirming.delete(id)
  }
  /** Sichert den Entwurf getrennt vom Inhalt. `true`: gesichert oder nichts offen. */
  function persist(id: string): Promise<boolean> {
    clearTimeout(timers.get(id))
    const run = settled(id).then(() => save(id))
    saving.set(id, run)
    void run.then(() => {
      if (saving.get(id) === run) saving.delete(id)
    })
    return run
  }
  /** Je Entwurfs-ID das letzte Sichern ohne Antwort und der Sicherungsstand, den sie bringt; ohne Erfolg keiner. */
  const writing = new Map<string, { draft: LocalDraft; saved: Promise<number | undefined> }>()
  /** Schickt den Entwurf an den Bestand und merkt den Stand seiner Zeile. */
  async function write(id: string, draft: LocalDraft, fallbackId?: string) {
    const valid = contexts.stillPresent(id)
    const stamp = known.get(draft.id)?.saved
    // Steht das vorige Sichern schon in der Zeile, ist es die eigene Fassung und keine fremde.
    const previous = writing.get(draft.id)?.draft
    const more = {
      ...(stamp !== undefined && { known: stamp }),
      ...(stamp !== undefined &&
        !fallbackId &&
        sent.get(id) === draft &&
        !isConfirming(id) && { retry: true as const }),
      ...(previous && isFrom(draft, previous) && { pending: previous }),
      ...(fallbackId !== undefined && { fallbackId })
    }
    const request = api.workContexts
      .saveDraft({ id, draft: { ...draft, ...more } })
      .catch(() => ({ reason: 'storage' as const }))
    const open = { draft, saved: request.then((reply) => ('value' in reply ? reply.value.saved : undefined)) }
    writing.set(draft.id, open)
    const reply = await request
    if (writing.get(draft.id) === open) writing.delete(draft.id)
    // Öffnete der Nutzer die Zeile inzwischen neu, zeigt er das hier Gesicherte nicht: Mit dessen Stand löschte ein Verwerfen es.
    const now = drafts.value[id]
    const isReopened = now?.id === draft.id && !isFrom(now, draft)
    // Überholte ein späteres Sichern diese Antwort, gilt dessen Stand.
    const isLatest = 'value' in reply && (known.get(draft.id)?.saved ?? 0) <= reply.value.saved
    if (valid() && isLatest && !isReopened) known.set(draft.id, { saved: reply.value.saved, draft })
    return reply
  }
  /** `fallbackId`: Die Seite endet und hört keine Antwort mehr; statt `stale` legt der Bestand den Entwurf dort an. */
  async function save(id: string, fallbackId?: string): Promise<boolean> {
    // Schon so gesichert und zur Bestätigung unterwegs: Dem fügt ein weiteres Sichern nichts hinzu.
    if (isConfirming(id) && !unsaved.value.includes(id)) return true
    await answered(id)
    const draft = drafts.value[id]
    if (!draft) return true
    const reply = await write(id, draft, fallbackId)
    if ('reason' in reply && reply.reason === 'stale') return fork(id, draft)
    const saved = 'value' in reply
    if (drafts.value[id] === draft) mark(id, saved)
    // Inzwischen bestätigt oder verworfen: Dann ist nichts mehr offen.
    return !drafts.value[id] || (saved && drafts.value[id] === draft)
  }
  /** Ein anderes Fenster sicherte dieselbe Zeile: Dieser Entwurf geht unter eigener ID weiter. */
  function fork(id: string, draft: LocalDraft): Promise<boolean> {
    const now = drafts.value[id]
    if (!now || now.id !== draft.id) return Promise.resolve(false)
    const own = inOrder({ ...now, id: crypto.randomUUID(), operationId: crypto.randomUUID() }, now)
    clicks.fork(id, now, own)
    drafts.value = { ...drafts.value, [id]: own }
    return save(id)
  }

  async function send(id: string, draft: LocalDraft, draftSaved: number | undefined) {
    const { title, titleBase, changes, base, operationId } = draft
    const change = {
      id,
      operationId,
      base,
      changes,
      draftId: draft.id,
      ...(draftSaved !== undefined && { draftSaved }),
      ...(title !== undefined && { title }),
      ...(title !== undefined && titleBase !== undefined && titleBase !== base && { titleBase })
    }
    return api.workContexts.update(change).catch(() => ({ reason: 'storage' as const }))
  }
  /**
   * Bestätigt die beim Klick gezeigte Fassung (120). Ein Vorgang mit offenem Ausgang geht zuerst mit derselben ID
   * hinaus. Danach gilt nur der noch offene Teil des Klicks. Eine Ablehnung lässt den Entwurf stehen.
   */
  async function commit(id: string, shown = drafts.value[id]): Promise<WorkContext | undefined> {
    const now = drafts.value[id]
    if (!shown || !now || !isFrom(now, shown, true)) return undefined
    if (now === shown) clearTimeout(timers.get(id))
    const { choice, end } = clicks.begin(id, shown, now)
    try {
      let context: WorkContext | undefined
      while (choice.draft) {
        // Erst nach dem Sichern steht fest, welche Zeile die Bestätigung mitnehmen darf.
        await settled(id)
        if (!choice.draft) break
        const retry = sent.get(id)
        context = await confirm(id, retry ?? choice.draft)
        if (!context || !retry) break
      }
      return context
    } finally {
      end()
    }
  }

  /** Ein einzelner Vorgang. Ein zweiter Klick kann ihn schon abgeglichen haben. */
  async function confirm(id: string, draft: LocalDraft) {
    const valid = contexts.stillPresent(id)
    sent.set(id, draft)
    const draftSaved = confirmed(draft)
    const open = { draft, reply: send(id, draft, draftSaved) }
    confirming.set(id, open)
    const reply = await open.reply
    if (confirming.get(id) === open) confirming.delete(id)
    if (!valid()) return undefined
    if ('reason' in reply) return refused(id, reply, draft)
    // Bei einer Wiederholung zeigt der Editor den heutigen Stand. Die nächste Änderung beruht aber
    // auf dem eigenen Vorgang, nicht auf einer inzwischen fremden Änderung (121).
    if (sent.get(id) !== draft) return contexts.show(contexts.settle(reply))
    sent.delete(id)
    // Die Bestätigung nahm die gesicherte Zeile mit; ein Rest beginnt eine neue. Steht schon Späteres darin, sichert er sie.
    if (draftSaved !== undefined) {
      known.delete(draft.id)
      unlist(id, draft.id, draftSaved)
    }
    const context = contexts.show(contexts.settle(reply))
    const { operationRevision, operationConflicts } = reply.value
    const revision = operationRevision ?? reply.value.revision
    const conflicts =
      operationRevision === undefined
        ? reply.value.conflicts.filter((item) => item.revision === revision).map(({ entryId }) => entryId)
        : operationConflicts
    advance(id, draft, { revision, conflicts: new Set(conflicts) })
    return context
  }
  /**
   * `done` ist ganz bestätigt: Was dieses Fenster davon oder von einem Vorgänger noch gesichert hat, ginge sonst wieder als
   * Entwurf auf, etwa nach einem Sichern, dessen Antwort erst jetzt kommt (118). Bleibt die Zeile offen, sichert er sie weiter.
   */
  async function sweep(id: string, done: LocalDraft) {
    for (const row of [known.get(done.id), writing.get(done.id)]) {
      if (!row || !isFrom(done, row.draft)) continue
      const saved = await row.saved
      if (saved === undefined || drafts.value[id]?.id === done.id) continue
      if ((await erase(id, done.id, saved)) === 'gone') unlist(id, done.id, saved)
    }
  }
  /** Bei offenem Ausgang bleibt der gesendete Vorgang für den Abgleich; der Entwurf bleibt in jedem Fall. */
  function refused(id: string, reply: Problem, sentDraft: LocalDraft) {
    contexts.settle(reply)
    // Inzwischen verworfen oder ein anderer unterwegs: Die späte Ablehnung geht den nichts an.
    if (sent.get(id) !== sentDraft) return undefined
    if (!UNCERTAIN.includes(reply.reason)) sent.delete(id)
    // Diese ID ist vergeben: Der Entwurf bekommt eine neue, sonst bliebe er dauerhaft abgewiesen.
    const draft = drafts.value[id]
    if (reply.reason === 'operation-reused' && draft)
      drafts.value = { ...drafts.value, [id]: inOrder({ ...draft, operationId: crypto.randomUUID() }, draft) }
    if (drafts.value[id]) void persist(id)
    return undefined
  }
  /**
   * Hebt den Entwurf nach bestätigtem `draft` auf die Revision des Vorgangs. Ein inzwischen übernommener anderer Entwurf
   * bleibt, wie er ist: Was in ihm fehlt, hat der Nutzer nicht entfernt.
   */
  function advance(id: string, draft: LocalDraft, outcome: Outcome) {
    const now = drafts.value[id]
    if (!now || !isFrom(now, draft, true)) {
      void sweep(id, draft)
      return
    }
    const { next, previous } = clicks.advance(id, draft, now, outcome)
    if (!next) {
      drop(id)
      void sweep(id, now)
      return
    }
    put(id, next)
    asRest(next, now, previous)
    void sweep(id, draft)
  }

  /** Löscht eine gesicherte Zeile, aber nur im Sicherungsstand `draftSaved`. `newer`: Eine andere Fassung blieb. */
  async function erase(id: string, draftId: string, draftSaved: number | undefined) {
    const input = { id, draftId, ...(draftSaved !== undefined && { draftSaved }) }
    const reply = await api.workContexts.discardDraft(input).catch(() => ({ reason: 'storage' as const }))
    if ('value' in reply) return 'gone' as const
    return reply.reason === 'newer-draft' ? ('newer' as const) : ('failed' as const)
  }
  /** Merkt, ob von diesem Entwurf eine neuere Fassung blieb. `true`: Er ist fort. */
  function noteErased(draftId: string, outcome: Awaited<ReturnType<typeof erase>>): boolean {
    const others = newer.value.filter((one) => one !== draftId)
    if (outcome !== 'failed') newer.value = outcome === 'newer' ? [...others, draftId] : others
    return outcome === 'gone'
  }

  /**
   * Verwirft ausdrücklich, auch den gesicherten Entwurf in der Fassung, die dieses Fenster kennt. `false`: Er blieb, etwa
   * weil ein anderes Fenster ihn inzwischen weiterschrieb (`newer`).
   */
  async function discard(id: string): Promise<boolean> {
    const draft = drafts.value[id]
    if (!draft) return true
    const stamp = known.get(draft.id)?.saved
    const open = writing.get(draft.id)
    drop(id)
    known.delete(draft.id)
    // Ein Vorgang mit offenem Ausgang geht nicht noch einmal hinaus: Sonst schriebe er das Verworfene doch.
    sent.delete(id)
    let outcome = await erase(id, draft.id, stamp)
    if (outcome === 'newer' && open && isFrom(draft, open.draft)) {
      // Vielleicht nur das eigene, noch laufende Sichern. Hat der Nutzer die Zeile inzwischen neu geöffnet, bleibt sie.
      const own = await open.saved
      if (own !== undefined && drafts.value[id]?.id !== draft.id) outcome = await erase(id, draft.id, own)
    }
    return noteErased(draft.id, outcome)
  }

  /** Verwirft eine gelistete Zeile, ohne sie zu übernehmen, in der gelisteten Fassung. `false`: Sie blieb. */
  async function discardStored(id: string, draftId: string): Promise<boolean> {
    const row = storedDrafts.value[id]?.find((one) => one.id === draftId)
    if (!row) return true
    const isGone = noteErased(draftId, await erase(id, draftId, row.saved))
    await loadStored(id)
    return isGone
  }

  /** Übernimmt nach Neustart den zuletzt gesicherten Entwurf, wenn hier keiner offen ist; über `newer` entscheidet der Nutzer. */
  async function restore(id: string) {
    const valid = contexts.stillPresent(id)
    const stored = await loadStored(id)
    if (!valid()) return undefined
    const latest = stored?.findLast((row) => !newer.value.includes(row.id))
    if (!latest || drafts.value[id]) return drafts.value[id]
    const draft = opened(latest)
    drafts.value = { ...drafts.value, [id]: draft }
    return draft
  }

  /** Wie oft dieses Fenster je Stand bestätigte: Eine Liste von davor ist veraltet. */
  const confirmations = new Map<string, number>()

  /** Nimmt eine bestätigte Zeile aus der gelesenen Liste: Im Bestand gibt es sie nicht mehr. Eine neuere Fassung bleibt. */
  function unlist(id: string, draftId: string, saved: number) {
    confirmations.set(id, (confirmations.get(id) ?? 0) + 1)
    const rows = storedDrafts.value[id]
    if (!rows?.some((row) => row.id === draftId && row.saved === saved)) return
    const others = rows.filter((row) => row.id !== draftId || row.saved !== saved)
    storedDrafts.value = { ...storedDrafts.value, [id]: others }
  }

  /** Liest die gesicherten Entwürfe eines Stands, auch die anderer Fenster. */
  async function loadStored(id: string) {
    const valid = contexts.stillPresent(id)
    const before = confirmations.get(id)
    const reply = await api.workContexts.drafts({ id }).catch(() => ({ reason: 'storage' as const }))
    if (!valid()) return undefined
    const stored = contexts.settle(reply)
    // Vor einer Bestätigung gefragt, nennt die Antwort vielleicht noch, was es nicht mehr gibt.
    if (stored && confirmations.get(id) !== before) return loadStored(id)
    if (stored) storedDrafts.value = { ...storedDrafts.value, [id]: stored }
    return stored
  }

  /**
   * Übernimmt einen gesicherten Entwurf, etwa den eines anderen Fensters, als offenen Entwurf.
   * Der bisher offene wird zuerst gesichert und bleibt so erreichbar. `false`: nicht übernommen.
   */
  async function adopt(id: string, draftId: string): Promise<boolean> {
    const chosen = storedDrafts.value[id]?.find((draft) => draft.id === draftId)
    if (!chosen) return false
    const valid = contexts.stillPresent(id)
    if (drafts.value[id] && !(await persist(id))) return false
    if (!valid()) return false
    clearTimeout(timers.get(id))
    clicks.cancel(id)
    drafts.value = { ...drafts.value, [id]: opened(chosen) }
    mark(id, true)
    newer.value = newer.value.filter((one) => one !== draftId)
    await loadStored(id)
    return true
  }

  /**
   * Steht der gesicherte Entwurf noch irgendwo, in einer Zeile oder im bestätigten Inhalt? Ein anderes Fenster kann seine
   * Zeile inzwischen verworfen, überschrieben oder bestätigt haben. Im Zweifel nein: Lieber steht er zweimal da als nirgends.
   */
  async function isKept(id: string): Promise<boolean> {
    const draft = drafts.value[id]
    if (!draft) return true
    const failed = () => ({ reason: 'storage' as const })
    const rows = await api.workContexts.drafts({ id }).catch(failed)
    if ('reason' in rows) return false
    if (rows.value.some((row) => isIn(draft, row))) return true
    const context = await api.workContexts.read({ id }).catch(failed)
    return 'value' in context && isConfirmedIn(draft, context.value)
  }
  /** Sorgt dafür, dass der offene Entwurf gesichert ist: ungesichert sichern, sonst nachsehen, ob er noch da ist. */
  async function keep(id: string): Promise<boolean> {
    const isSaved = !unsaved.value.includes(id) && (isConfirming(id) || (await isKept(id)))
    return isSaved || persist(id)
  }

  /** Sichert alle Entwürfe, auch was dabei noch getippt wird, höchstens `LEAVE_SAVE_MS` lang. */
  async function saveAll(): Promise<boolean> {
    let isOver = false
    async function round(): Promise<boolean> {
      const before = drafts.value
      await Promise.all(Object.keys(before).map(keep))
      const open = unsaved.value.filter((id) => drafts.value[id])
      if (open.length === 0) return true
      // Unverändert und doch ungesichert: Das Sichern scheiterte. Sonst kam während des Sicherns etwas dazu.
      return !isOver && open.every((id) => before[id] !== drafts.value[id]) && round()
    }
    let timer: ReturnType<typeof setTimeout> | undefined
    // Ohne Antwort gilt ein Sichern als aufgegeben: Ein erneuter Versuch wartet nicht darauf.
    const giveUp = (resolve: (value: false) => void) => {
      isOver = true
      saving.clear()
      resolve(false)
    }
    const late = new Promise<false>((resolve) => (timer = setTimeout(() => giveUp(resolve), LEAVE_SAVE_MS)))
    return Promise.race([round(), late]).finally(() => clearTimeout(timer))
  }
  /** Die Entwürfe, die eben vor dem Schließen gesichert waren; das Ende der Seite sichert sie nicht noch einmal. */
  let checked = new WeakSet<LocalDraft>()
  function noteChecked() {
    checked = new WeakSet(Object.values(drafts.value))
    // Geht das Fenster doch nicht gleich, kann ein anderes die Zeile wieder ändern.
    setTimeout(() => (checked = new WeakSet()), LEAVE_SAVE_MS)
  }

  /** Vor dem Schließen und Beenden: sichern, sonst fragen. Verwerfen gilt erst mit dem Ende des Fensters. */
  async function confirmLeave(revoke: () => void = () => {}, acknowledge: () => void = () => {}): Promise<boolean> {
    revokeLeave = undefined
    discarded.clear()
    for (;;) {
      if (await saveAll()) {
        noteChecked()
        revokeLeave = revoke
        return true
      }
      // Die Rückfrage dieses Fensters steht; der Hauptprozess fragt nicht zusätzlich.
      acknowledge()
      const text = m().workContexts.draft
      const choice = await editing.ask({
        message: text.leaveUnsaved,
        detail: text.leaveDetail,
        choices: [
          { id: 'retry', label: text.saveAgain },
          { id: 'cancel', label: text.returnToDraft },
          { id: 'discard', label: text.discard }
        ],
        defaultId: 'cancel',
        cancelId: 'cancel'
      })
      if (choice === 'cancel') return false
      if (choice === 'discard') {
        for (const id of Object.keys(drafts.value)) discarded.add(id)
        revokeLeave = revoke
        return true
      }
    }
  }
  editing.addLeaveCheck(confirmLeave, () => unsaved.value.length > 0)
  editing.onStay(() => discarded.clear())

  /**
   * Das Fenster geht: Verworfenes ausdrücklich löschen, alles andere noch einmal sichern, außer es war eben noch gesichert.
   * Auf eine Antwort wartet hier nichts mehr: Was gesichert und zur Bestätigung unterwegs ist, bleibt so; was nicht
   * gesichert ist, geht gleich hinaus, auch neben einem laufenden Sichern, notfalls unter neuer ID.
   */
  function leave() {
    for (const [id, draft] of Object.entries(drafts.value)) {
      if (discarded.has(id)) void discard(id)
      else if (checked.has(draft)) continue
      else if (unsaved.value.includes(id)) {
        confirming.delete(id)
        void save(id, crypto.randomUUID())
      } else if (!isConfirming(id)) void persist(id)
    }
  }
  // Ohne Fenster (Tests ohne DOM) gibt es kein Ende der Seite.
  if ('window' in globalThis) useDomEvent('window', 'pagehide', leave)

  return {
    drafts,
    unsaved,
    storedDrafts,
    newer,
    forget,
    change,
    rename,
    persist,
    commit,
    discard,
    discardStored,
    restore,
    loadStored,
    adopt,
    confirmLeave,
    leave
  }
})
