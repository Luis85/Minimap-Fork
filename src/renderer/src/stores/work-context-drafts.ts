import { defineStore } from 'pinia'
import { ref, shallowRef } from 'vue'
import type { EntryChange } from '../../../shared/work-contexts/entries'
import type { WorkContext, WorkContextAccess } from '../../../shared/work-contexts/model'
import { api } from '../app/api'
import { m } from '../composables/use-i18n'
import { isEmpty, rebase, withChange, type LocalDraft } from '../work-contexts/draft'
import { useEditingStore } from './editing'
import { useWorkContextsStore } from './work-contexts'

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
 * denselben Vorgang noch einmal: Er wirkt höchstens einmal. Vor dem Schließen des Fensters wird
 * gesichert; gelingt es nicht in `LEAVE_SAVE_MS`, fragt das Fenster: erneut, zurück oder verwerfen.
 */
export const useWorkContextDraftsStore = defineStore('work-context-drafts', () => {
  const contexts = useWorkContextsStore()
  const editing = useEditingStore()
  /** Je Stand der offene Entwurf; unveränderlich und ohne Proxy, damit er so über IPC geht. */
  const drafts = shallowRef<Record<string, LocalDraft>>({})
  /** Stände, deren letzter Entwurf nicht gesichert ist. */
  const unsaved = ref<string[]>([])
  const timers = new Map<string, ReturnType<typeof setTimeout>>()
  const sent = new Map<string, LocalDraft>()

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

  /** Ändert einen Eintrag im Entwurf, auf der Revision des geöffneten Stands. */
  function change(id: string, base: number, entryChange: EntryChange) {
    put(id, withChange(draftFor(id, base), entryChange))
  }
  function rename(id: string, base: number, title: string) {
    put(id, { ...draftFor(id, base), title })
  }

  /** Sichert den Entwurf getrennt vom Inhalt. `true`: gesichert oder nichts offen. */
  async function persist(id: string): Promise<boolean> {
    clearTimeout(timers.get(id))
    const draft = drafts.value[id]
    if (!draft) return true
    const reply = await api.workContexts.saveDraft({ id, draft }).catch(() => ({ reason: 'storage' as const }))
    const saved = 'value' in reply
    if (drafts.value[id] === draft) mark(id, saved)
    return saved && drafts.value[id] === draft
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
    const context = contexts.show(contexts.settle(reply))
    const rest = advance(id, draft, reply.value.revision)
    return retry && rest ? commit(id) : context
  }
  /** Bei offenem Ausgang bleibt der gesendete Vorgang für den Abgleich; der Entwurf bleibt in jedem Fall. */
  function refused(id: string, reply: Problem) {
    if (!UNCERTAIN.includes(reply.reason)) sent.delete(id)
    contexts.settle(reply)
    if (drafts.value[id]) void persist(id)
    return undefined
  }
  /** Hebt den Entwurf nach bestätigtem `draft` auf `revision`. `true`: Es bleibt etwas zu bestätigen. */
  function advance(id: string, draft: LocalDraft, revision: number) {
    const now = drafts.value[id]
    const next = now && rebase(now, draft, revision, crypto.randomUUID())
    if (!next || isEmpty(next)) {
      drop(id)
      return false
    }
    put(id, next)
    return true
  }

  /** Verwirft ausdrücklich, auch den gesicherten Entwurf. */
  async function discard(id: string) {
    const draft = drafts.value[id]
    if (!draft) return true
    drop(id)
    const reply = await api.workContexts.discardDraft({ id, draftId: draft.id }).catch(() => ({ reason: 'storage' }))
    return 'value' in reply
  }

  /** Übernimmt nach Neustart den zuletzt gesicherten Entwurf, wenn hier keiner offen ist. */
  async function restore(id: string) {
    const stored = contexts.settle(await api.workContexts.drafts({ id }))
    const latest = stored?.at(-1)
    if (!latest || drafts.value[id]) return drafts.value[id]
    const { saved: _saved, title, ...rest } = latest
    const draft: LocalDraft = title === undefined ? rest : { ...rest, title }
    drafts.value = { ...drafts.value, [id]: draft }
    return draft
  }

  /** Sichert alle Entwürfe, höchstens `LEAVE_SAVE_MS` lang. */
  async function saveAll(): Promise<boolean> {
    const all = Promise.all(Object.keys(drafts.value).map(persist)).then((results) => results.every(Boolean))
    let timer: ReturnType<typeof setTimeout> | undefined
    const late = new Promise<false>((resolve) => (timer = setTimeout(() => resolve(false), LEAVE_SAVE_MS)))
    return Promise.race([all, late]).finally(() => clearTimeout(timer))
  }

  /** Vor dem Schließen und Beenden: sichern, sonst fragen. Verwerfen gilt erst mit dem Ende des Fensters. */
  async function confirmLeave(): Promise<boolean> {
    for (;;) {
      if (await saveAll()) return true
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
      if (choice === 'discard') return true
    }
  }
  editing.addLeaveCheck(confirmLeave)

  return { drafts, unsaved, change, rename, persist, commit, discard, restore, confirmLeave }
})
