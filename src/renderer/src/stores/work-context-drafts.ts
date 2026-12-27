import { defineStore } from 'pinia'
import { ref, shallowRef } from 'vue'
import type { EntryChange, WorkContextDraftState } from '../../../shared/work-contexts/entries'
import type { WorkContext, WorkContextAccess } from '../../../shared/work-contexts/model'
import { api } from '../app/api'
import { m } from '../composables/use-i18n'
import { isEmpty, rebase, withChange, withTitle, type LocalDraft } from '../work-contexts/draft'
import { localDraftOf } from '../work-contexts/editor'
import { useDomEvent } from '../composables/use-dom-event'
import { useEditingStore } from './editing'
import { useWorkContextsStore } from './work-contexts'

type DiscardAnswer = { draft: LocalDraft; known: number | null }
type Problem = Exclude<WorkContextAccess<WorkContext>, { value: WorkContext }>

/** Wie lange das Sichern beim Schließen höchstens dauern darf, bevor die Rückfrage kommt. */
export const LEAVE_SAVE_MS = 3_000
/** Verzögerung, mit der Eingaben als Entwurf gesichert werden. */
export const DRAFT_DELAY_MS = 300
/** Ausgang offen: Die Änderung kann geschrieben sein, die Antwort fehlt. Dann mit derselben ID abgleichen. */
const UNCERTAIN: readonly string[] = ['storage', 'busy']

/**
 * Nutzerentwürfe zu Arbeitsständen (M15, Ticket 50), getrennt vom bestätigten Inhalt. Eingaben
 * werden verzögert als Entwurf gesichert; eine fremde Änderung berührt keinen Entwurf. Bestätigen
 * führt je Eintrag zusammen. Bleibt der Ausgang offen, sendet die nächste Bestätigung zuerst
 * denselben Vorgang noch einmal. Er wirkt höchstens einmal. Vor dem Schließen sichert das Fenster
 * nur offene Änderungen. Gelingt das nicht in `LEAVE_SAVE_MS`, kann der Nutzer erneut sichern,
 * zum Entwurf zurückkehren oder die ungesicherten Änderungen verwerfen.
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
  const timers = new Map<string, ReturnType<typeof setTimeout>>()
  const sent = new Map<string, LocalDraft>()
  /**
   * Je Entwurfs-ID der Sicherungsstand seiner Zeile, den dieses Fenster zuletzt kannte (P1-7). Sicherte
   * inzwischen ein anderes Fenster dieselbe Zeile, antwortet der Bestand `stale`; dann geht dieser
   * Entwurf unter eigener ID weiter und beide bleiben erhalten.
   */
  const known = new Map<string, number>()
  /** Nur die Verzweigung ändert die Kennung ohne neue Eingabe. Alle anderen Fassungen bleiben verschieden. */
  const forkedFrom = new WeakMap<LocalDraft, LocalDraft>()
  const inputOf = (draft?: LocalDraft) => draft && (forkedFrom.get(draft) ?? draft)
  /** Beim Schließen ausdrücklich verworfen: entfällt erst mit dem Ende des Fensters. */
  let discarded = new Map<string, DiscardAnswer>()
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
  function withdraw(): void {
    revokeLeave?.()
    revokeLeave = undefined
    discarded.clear()
  }
  function put(id: string, draft: LocalDraft) {
    withdraw()
    drafts.value = { ...drafts.value, [id]: draft }
    mark(id, false)
    clearTimeout(timers.get(id))
    timers.set(
      id,
      setTimeout(() => void persist(id), DRAFT_DELAY_MS)
    )
  }
  function drop(id: string) {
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
  /** Sichert den Entwurf getrennt vom Inhalt. `true`: gesichert oder nichts offen. */
  function persist(id: string): Promise<boolean> {
    clearTimeout(timers.get(id))
    const previous = saving.get(id)
    const run = previous
      ? Promise.race([previous, new Promise((resolve) => setTimeout(resolve, LEAVE_SAVE_MS))]).then(() => save(id))
      : save(id)
    saving.set(id, run)
    void run.then(() => {
      if (saving.get(id) === run) saving.delete(id)
    })
    return run
  }
  async function save(id: string): Promise<boolean> {
    const draft = drafts.value[id]
    // Bis zum Ende der vorigen Sicherung kann dieselbe Fassung schon gesichert oder ersetzt sein.
    if (!draft || !unsaved.value.includes(id)) return true
    const stamp = known.get(draft.id)
    const reply = await api.workContexts
      .saveDraft({ id, draft: { ...draft, ...(stamp !== undefined && { known: stamp }) } })
      .catch(() => ({ reason: 'storage' as const }))
    // Eine spätere Eingabe auf derselben Grundlage braucht den neuen Sicherungsstand. Nach
    // Verwerfen und Wiederanlage gehört aber auch dieselbe ID zu einer anderen Fassung.
    if (drafts.value[id]?.id !== draft.id || known.get(draft.id) !== stamp) return false
    if ('reason' in reply) return reply.reason === 'stale' ? fork(id, draft) : false
    known.set(draft.id, reply.value.saved)
    if (drafts.value[id] !== draft) return false
    mark(id, true)
    return true
  }
  /** Ein anderes Fenster sicherte dieselbe Zeile: Dieser Entwurf geht unter eigener ID weiter. */
  function fork(id: string, draft: LocalDraft): Promise<boolean> {
    const now = drafts.value[id]
    if (!now || now.id !== draft.id) return Promise.resolve(false)
    // Eine späte Antwort darf keinen gesicherten oder zum Verwerfen vorgemerkten Entwurf neu anlegen.
    if (!unsaved.value.includes(id) || discarded.get(id)?.draft === now) return Promise.resolve(false)
    const branch = { ...now, id: crypto.randomUUID(), operationId: crypto.randomUUID() }
    forkedFrom.set(branch, forkedFrom.get(now) ?? now)
    drafts.value = { ...drafts.value, [id]: branch }
    return save(id)
  }

  async function send(id: string, draft: LocalDraft) {
    const { title, changes, base, operationId } = draft
    const change = { id, operationId, base, changes, draftId: draft.id, ...(title !== undefined && { title }) }
    return api.workContexts.update(change).catch(() => ({ reason: 'storage' as const }))
  }
  /**
   * Bestätigt den Entwurf. Ein Vorgang mit offenem Ausgang geht zuerst noch einmal mit derselben ID
   * hinaus; erst danach der Rest. Bei Ablehnung bleibt der Entwurf, wie er ist.
   */
  async function commit(id: string): Promise<WorkContext | undefined> {
    clearTimeout(timers.get(id))
    const retry = sent.get(id)
    const draft = retry ?? drafts.value[id]
    if (!draft) return undefined
    sent.set(id, draft)
    const reply = await send(id, draft)
    if ('reason' in reply) return refused(id, reply)
    sent.delete(id)
    // Die Bestätigung nahm die gesicherte Zeile mit; ein Rest beginnt eine neue.
    known.delete(draft.id)
    const context = contexts.show(contexts.settle(reply))
    const rest = advance(id, draft, reply.value)
    return retry && rest ? commit(id) : context
  }
  /** Bei offenem Ausgang bleibt der gesendete Vorgang für den Abgleich; der Entwurf bleibt in jedem Fall. */
  function refused(id: string, reply: Problem) {
    if (!UNCERTAIN.includes(reply.reason)) sent.delete(id)
    contexts.settle(reply)
    // Diese ID ist vergeben: Der Entwurf bekommt eine neue, sonst bliebe er dauerhaft abgewiesen.
    const draft = drafts.value[id]
    if (reply.reason === 'operation-reused' && draft) put(id, { ...draft, operationId: crypto.randomUUID() })
    if (drafts.value[id]) void persist(id)
    return undefined
  }
  /** Hebt den Entwurf nach bestätigtem `draft` auf `revision`. `true`: Es bleibt etwas zu bestätigen. */
  function advance(id: string, draft: LocalDraft, { revision, conflicts }: WorkContext) {
    const now = drafts.value[id]
    const opened = new Set(conflicts.filter((item) => item.revision === revision).map(({ entryId }) => entryId))
    const next = now && rebase(now, draft, { revision, conflicts: opened }, crypto.randomUUID())
    if (!next || isEmpty(next)) {
      drop(id)
      return false
    }
    put(id, next)
    return true
  }

  /**
   * Verwirft ausdrücklich, auch den gesicherten Entwurf. Editor und Fenster nennen den gezeigten
   * Entwurf. Bei einer Rückfrage gilt der Sicherungsstand vor der Frage, auch nach späterer Antwort
   * auf ein Sichern. Ohne gezeigten Entwurf bleibt das ausdrückliche Verwerfen nach ID möglich.
   */
  async function discard(id: string, shown?: LocalDraft) {
    const draft = drafts.value[id]
    if (!draft) return true
    if (shown && shown !== draft) return false
    const answer = discarded.get(id)
    const stamp = answer?.draft === draft ? answer.known : (known.get(draft.id) ?? null)
    drop(id)
    known.delete(draft.id)
    const reply = await api.workContexts
      .discardDraft({ id, draftId: draft.id, ...(shown && { known: stamp }) })
      .catch(() => ({ reason: 'storage' }))
    return 'value' in reply
  }

  /** Übernimmt nach Neustart den zuletzt gesicherten Entwurf, wenn hier keiner offen ist. */
  async function restore(id: string) {
    const stored = await loadStored(id)
    const latest = stored?.at(-1)
    if (!latest || drafts.value[id]) return drafts.value[id]
    withdraw()
    const draft = localDraftOf(latest)
    known.set(latest.id, latest.saved)
    drafts.value = { ...drafts.value, [id]: draft }
    return draft
  }

  /** Liest die gesicherten Entwürfe eines Stands, auch die anderer Fenster. */
  async function loadStored(id: string) {
    const stored = contexts.settle(await api.workContexts.drafts({ id }).catch(() => ({ reason: 'storage' as const })))
    if (stored) storedDrafts.value = { ...storedDrafts.value, [id]: stored }
    return stored
  }

  /**
   * Übernimmt einen gesicherten Entwurf, etwa den eines anderen Fensters, als offenen Entwurf.
   * Offene Änderungen am bisherigen Entwurf werden zuerst gesichert. `false`: nicht übernommen.
   */
  async function adopt(id: string, draftId: string): Promise<boolean> {
    const chosen = storedDrafts.value[id]?.find((draft) => draft.id === draftId)
    if (!chosen) return false
    const before = inputOf(drafts.value[id])
    if (unsaved.value.includes(id) && !(await persist(id))) return false
    // Zwischen Sicherungsantwort und Übernahme kann eine Eingabe oder Löschung liegen.
    if (inputOf(drafts.value[id]) !== before || unsaved.value.includes(id)) return false
    clearTimeout(timers.get(id))
    withdraw()
    known.set(chosen.id, chosen.saved)
    drafts.value = { ...drafts.value, [id]: localDraftOf(chosen) }
    mark(id, true)
    await loadStored(id)
    return true
  }

  /** Sichert alle offenen Änderungen, höchstens `LEAVE_SAVE_MS` lang. */
  async function saveAll(): Promise<boolean> {
    let expired = false
    async function saveOpen(): Promise<boolean> {
      while (unsaved.value.length && !expired) {
        const ids = unsaved.value
        const before = drafts.value
        const results = await Promise.all(ids.map(persist))
        // Ein neuer Text macht das vorige Ergebnis ungültig. Ein Fehler für den aktuellen Text braucht eine Frage.
        if (ids.some((id, at) => !results[at] && drafts.value[id] === before[id])) return false
      }
      return !expired
    }
    let timer: ReturnType<typeof setTimeout> | undefined
    // Ohne Antwort gilt ein Sichern als aufgegeben: Ein erneuter Versuch wartet nicht darauf.
    const giveUp = (resolve: (value: false) => void) => {
      expired = true
      saving.clear()
      resolve(false)
    }
    const late = new Promise<false>((resolve) => (timer = setTimeout(() => giveUp(resolve), LEAVE_SAVE_MS)))
    return Promise.race([saveOpen(), late]).finally(() => clearTimeout(timer))
  }

  /** Nur die jetzt offenen Entwürfe in der jetzt bekannten Fassung kommen zum Verwerfen infrage. */
  function draftsAtQuestion() {
    const asked = drafts.value
    const open = new Map<string, DiscardAnswer>()
    for (const id of unsaved.value) {
      const draft = asked[id]
      if (draft) open.set(id, { draft, known: known.get(draft.id) ?? null })
    }
    return { asked, open }
  }

  /** Vor dem Schließen und Beenden: sichern, sonst fragen. Verwerfen gilt erst mit dem Ende des Fensters. */
  async function confirmLeave(revoke: () => void = () => {}, acknowledge: () => void = () => {}): Promise<boolean> {
    revokeLeave = undefined
    discarded.clear()
    for (;;) {
      const saved = await saveAll()
      if (!unsaved.value.length) {
        revokeLeave = revoke
        return true
      }
      if (saved) continue
      // Die Rückfrage dieses Fensters steht; der Hauptprozess fragt nicht zusätzlich.
      acknowledge()
      const { asked, open } = draftsAtQuestion()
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
        if (asked !== drafts.value) return false
        discarded = open
        // Bleibt das Fenster doch offen, wird wieder gesichert.
        editing.onLeaveEnd((how) => how === 'stays' && discarded.clear())
        revokeLeave = revoke
        return true
      }
    }
  }
  editing.addLeaveCheck(confirmLeave, () => unsaved.value.length > 0, 'revokes')

  /** Am Seitenende gilt Verwerfen auch nach einer späten Sicherung noch der damals bekannten Fassung. */
  function leave() {
    for (const [id, draft] of Object.entries(drafts.value)) {
      if (discarded.get(id)?.draft === draft) void discard(id, draft)
      else if (unsaved.value.includes(id)) void persist(id)
    }
  }
  // Ohne Fenster (Tests ohne DOM) gibt es kein Ende der Seite.
  if ('window' in globalThis) useDomEvent('window', 'pagehide', leave)

  return {
    drafts,
    unsaved,
    storedDrafts,
    forget,
    change,
    rename,
    persist,
    commit,
    discard,
    restore,
    loadStored,
    adopt,
    confirmLeave,
    leave
  }
})
