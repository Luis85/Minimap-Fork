import { defineStore } from 'pinia'
import { shallowReactive, shallowRef } from 'vue'
import type { NativeDraft } from '../../../shared/contract/native'
import type { Grant } from '../../../shared/work-contexts/access'
import { baseContext, baseDigest, baseText, emptyBase } from '../../../shared/work-contexts/base-context'
import {
  relationOf,
  type ContextUse,
  type Relation,
  type SessionLink,
  type ContextSuggestion,
  type SuggestionReason
} from '../../../shared/work-contexts/session-links'
import type { DeletedRef } from '../../../shared/work-contexts/deletion'
import { api } from '../app/api'
import { followOnce } from '../composables/use-followers'
import { m } from '../composables/use-i18n'
import { latest } from '../util/latest'
import { useWorkContextsStore } from './work-contexts'

const LIST_WAIT_MS = 10_000

/** Was die Vorschau eines Stands zeigt und bestätigen lässt; nur aktive Stände mit Inhalt. */
export interface Preview {
  id: string
  title: string
  revision: number
  digest: string
  text: string
  grants: Grant[]
}

/** Erst nach der Schreibantwort kann eine neue Liste diese Wahl bestätigen. */
interface LinkRequest {
  id: string
  sent: boolean
  linked: boolean
  finish?: (read: boolean) => void
}

/** Was am Eingabefeld einer Session steht. */
type Composer =
  | { kind: 'none' }
  | { kind: 'choice'; ids: string[]; reason: SuggestionReason }
  | { kind: 'link'; link: SessionLink; relation: Relation; preview: Preview | undefined }
  /** Das Schreibziel wurde endgültig gelöscht (Ticket 72): „Quelle gelöscht“, ohne Namen. */
  | { kind: 'removed' }

/** Widerrufen, wenn die Session eine Freigabe hatte und keine mehr gilt (D54: Widerruf geht vor). */
function revokedFor(session: string, grants: readonly Grant[]): boolean {
  const own = grants.filter((grant) => grant.session === session)
  return own.some((grant) => grant.revoked !== undefined) && !own.some((grant) => grant.revoked === undefined)
}

/**
 * Sessions und Grundkontext (M15, Ticket 58; D22, D47, D48, D54). Die Beziehungen und Verwendungen
 * hält der Bestand im Hauptprozess; hier stehen nur ihre Kopie, die Vorschau je Stand und die offene
 * Wahl bei Gleichstand, die nichts sendet. Ein Auftrag nimmt die bestätigte Fassung genau dann mit,
 * wenn der Anhang unverändert ist; der Hauptprozess prüft sie beim Versand erneut.
 */
export const useWorkContextSessionsStore = defineStore('work-context-sessions', () => {
  const contexts = useWorkContextsStore()
  const links = shallowRef<SessionLink[]>([])
  const uses = shallowRef<ContextUse[]>([])
  const deleted = shallowRef<DeletedRef[]>([])
  const previews = shallowReactive(new Map<string, Preview | null>())
  const choices = shallowReactive(new Map<string, { ids: string[]; reason: SuggestionReason }>())
  /** Bis das Fenster die Verknüpfung wieder gelesen hat, steht die Wahl noch aus. */
  const linking = shallowReactive(new Map<string, LinkRequest>())
  /** Sessions, deren Auftrag mit Kontext gerade unterwegs ist: kein zweiter mit demselben Anhang. */
  const sending = shallowReactive(new Set<string>())
  const safe = async <T>(reply: Promise<T>): Promise<T | { reason: 'storage' }> =>
    (await reply.catch(() => undefined)) ?? { reason: 'storage' }

  /** Liste und Meldungen zu Inhalt oder Rechten lesen denselben Stand. Nur die jüngste Vorschau zählt. */
  /** null bedeutet leer, undefined bedeutet Lesefehler. Nur ein Vorschlag ohne Auftrag
   * darf bei einem Lesefehler noch ein Schreibziel ohne Anhang vorbereiten. */
  type PreviewReply = Preview | null | undefined
  type Listener = (shown: PreviewReply) => void
  const reading = new Map<string, { waiting: Set<Listener> }>()
  function finishPreview(id: string, next: PreviewReply) {
    const request = reading.get(id)
    if (!request) return
    reading.delete(id)
    for (const resume of request.waiting) resume(next)
  }
  /** Eine Liste wartet nur auf ihre eigenen Anfragen. Sonst hält eine spätere
   * Rechteabfrage in einem anderen Chat auch schon angenommene Aufträge auf. */
  function updatePreview(id: string, waiting?: Listener) {
    const valid = contexts.stillPresent(id)
    const request = { waiting: reading.get(id)?.waiting ?? new Set<Listener>() }
    if (waiting) request.waiting.add(waiting)
    reading.set(id, request)
    return readPreview(id).then((next) => {
      if (reading.get(id) !== request) return
      const present = valid()
      finishPreview(id, present ? next : null)
      if (present) previews.set(id, next ?? null)
      confirmLinks()
    })
  }
  /** Wer den Inhalt übernimmt, braucht dagegen immer die jüngste Fassung. */
  function latestPreview(id: string) {
    return new Promise<PreviewReply>((resolve) => void updatePreview(id, resolve))
  }
  async function preview(id: string) {
    return (await latestPreview(id)) ?? null
  }
  /** Liest Stand, Struktur und Rechte als Nutzer und baut daraus die Vorschau; nichts wird gesendet. */
  async function readPreview(id: string): Promise<PreviewReply> {
    const [read, structure, access] = await Promise.all([
      safe(api.workContexts.read({ id })),
      safe(api.workContexts.structure({ id })),
      safe(api.workContexts.access({ id }))
    ])
    if (!('value' in read && 'value' in structure && 'value' in access)) return undefined
    let next: Preview | null = null
    if ((read.value.state ?? 'active') === 'active') {
      const base = baseContext(read.value.entries, structure.value, access.value.sections)
      if (!emptyBase(base)) {
        const words = m().workContextStructure
        const text = baseText(read.value.title, read.value.revision, base, {
          kinds: words.kinds,
          priorityName: words.tasks.priorityName,
          progress: words.tasks.progress
        })
        const { title, revision } = read.value
        next = { id, title, revision, digest: baseDigest(base), text, grants: access.value.grants }
      }
    }
    return next
  }

  /** Der Anhang und die Wahl verschwinden sofort. Bis zum Neulesen verlangt ein verlorenes Ziel eine Entscheidung. */
  function forget(id: string) {
    finishPreview(id, null)
    previews.delete(id)
    for (const [session, choice] of choices) {
      if (!choice.ids.includes(id)) continue
      const ids = choice.ids.filter((one) => one !== id)
      if (ids.length) choices.set(session, { ...choice, ids })
      else choices.delete(session)
    }
    const lost = new Set(
      links.value.filter((link) => link.contextId === id && link.role === 'target').map((x) => x.session)
    )
    for (const [session, request] of linking) {
      if (request.id !== id) continue
      if (request.linked) lost.add(session)
      request.finish?.(false)
    }
    if (lost.size) {
      const missing = [...lost].filter(
        (session) =>
          !deleted.value.some((ref) => ref.session === session && ref.contextId === id && ref.kind === 'target')
      )
      deleted.value = [
        ...deleted.value,
        ...missing.map((session) => ({ session, contextId: id, kind: 'target' as const }))
      ]
    }
    links.value = links.value.filter((link) => link.contextId !== id)
    uses.value = uses.value.filter((use) => use.contextId !== id)
  }

  const nextList = latest()
  let pendingList = false
  /** Die Meldung nach dem Löschen liest die Verknüpfungen neu. Keine ältere Liste darf den Anhang zurückholen. */
  function load(): Promise<void> {
    const current = nextList()
    pendingList = true
    return contexts.withDeletions(async (gone) => {
      const reply = await safe(api.workContexts.sessions())
      if (!current()) return
      const state = 'value' in reply ? reply.value : undefined
      links.value = state?.links.filter((link) => !gone.has(link.contextId)) ?? []
      uses.value = state?.uses.filter((use) => !gone.has(use.contextId)) ?? []
      // Im bestätigenden Fenster kann die Löschung schon bekannt sein, bevor die neue Liste kommt.
      if (state) {
        const reported = state.deleted ?? []
        const kept = deleted.value.filter(
          (ref) =>
            gone.has(ref.contextId) &&
            !reported.some(
              (one) => one.contextId === ref.contextId && one.session === ref.session && one.kind === ref.kind
            )
        )
        deleted.value = [...reported, ...kept]
      }
      const targets = new Set(links.value.filter((link) => link.role === 'target').map((link) => link.contextId))
      const updates = [...targets].map((id) => updatePreview(id))
      if (current()) {
        pendingList = false
        confirmLinks()
      }
      await Promise.all(updates)
    })
  }

  const targetOf = (session: string) => links.value.find((link) => link.session === session && link.role === 'target')
  /** Die Vorschau eines anderen Ziels darf die Bestätigung weder aufhalten noch auslösen. */
  function confirmLinks() {
    if (pendingList) return
    for (const [session, request] of linking) {
      const selected = targetOf(session)?.contextId === request.id
      if (!selected || !reading.has(request.id)) request.finish?.(selected)
    }
  }
  function relation(link: SessionLink): Relation {
    const shown = previews.get(link.contextId) ?? undefined
    const attachable = shown && { revision: shown.revision, digest: shown.digest }
    return relationOf(link, uses.value, { attachable, revoked: revokedFor(link.session, shown?.grants ?? []) })
  }
  function composer(session: string): Composer {
    const choice = choices.get(session)
    if (choice) return { kind: 'choice', ...choice }
    const link = targetOf(session)
    if (!link)
      return deleted.value.some((ref) => ref.session === session && ref.kind === 'target')
        ? { kind: 'removed' }
        : { kind: 'none' }
    return { kind: 'link', link, relation: relation(link), preview: previews.get(link.contextId) ?? undefined }
  }
  /** Der bestätigbare Anhang; ohne ihn geht der Auftrag ohne Kontext. */
  function attachedFor(session: string): NativeDraft['workContext'] {
    const shown = composer(session)
    if (shown.kind !== 'link' || shown.relation.kind !== 'attached' || !shown.link.attached) return undefined
    return { id: shown.link.contextId, ...shown.link.attached }
  }
  /** Offene Wahl, geänderter oder widerrufener Anhang: kein ungeprüfter Versand. */
  function blocks(session: string): boolean {
    if (linking.has(session)) return true
    const shown = composer(session)
    // Ein gelöschtes Schreibziel verlangt eine Entscheidung wie im Clickdummy: ohne Kontext weiter.
    if (shown.kind === 'choice' || shown.kind === 'removed') return true
    return shown.kind === 'link' && !!shown.link.attached && shown.relation.kind !== 'attached'
  }

  async function settle(reply: Promise<{ value: true } | { reason: string }>) {
    const done = await safe(reply)
    await load()
    return 'value' in done
  }
  /** Eine Meldung kann das Nachlesen überholen. Es zählt die jüngste übernommene Liste samt Vorschauen. */
  function checkList(request: LinkRequest) {
    return new Promise<boolean>((resolve) => {
      request.finish = resolve
      void load()
    })
  }
  /** Macht den Stand zum Schreibziel, mit Anhang, wenn sein Grundkontext etwas enthält. */
  async function attach(session: string, id: string, origin: boolean, mode: 'choice' | 'suggestion' = 'choice') {
    const valid = contexts.stillPresent(id)
    const request: LinkRequest = { id, sent: false, linked: false }
    linking.get(session)?.finish?.(false)
    linking.set(session, request)
    const current = () => valid() && linking.get(session) === request
    try {
      const shown = await latestPreview(id)
      if (!current() || (shown === undefined && mode !== 'suggestion')) return false
      const attached = shown ? { revision: shown.revision, digest: shown.digest } : undefined
      const input = { contextId: id, session, origin, ...(attached && { attached }) }
      request.sent = true
      request.linked = 'value' in (await safe(api.workContexts.attachSession(input)))
      if (!current()) {
        void load()
        return false
      }
      const read = await checkList(request)
      if (!read || !request.linked || !current() || targetOf(session)?.contextId !== id) return false
      choices.delete(session)
      return true
    } finally {
      if (linking.get(session) === request) linking.delete(session)
    }
  }
  /** Ein Vorschlag aktiviert nichts: Er bereitet höchstens einen entfernbaren Anhang vor. */
  async function begin(session: string, suggestion: ContextSuggestion) {
    if (suggestion.kind === 'single') return attach(session, suggestion.id, true, 'suggestion')
    if (suggestion.kind === 'tie') choices.set(session, { ids: suggestion.ids, reason: suggestion.reason })
    return true
  }
  /** Hier gestartet ist nur, was eine Session als erste Verknüpfung bekommt (S-30). */
  const fresh = (session: string) => !links.value.some((link) => link.session === session)
  const choose = (session: string, id: string) => attach(session, id, fresh(session))
  /** Zwischen Wahl und angezeigtem Chat kann eine Meldung die Rechte erneut abfragen.
   * Bleibt die Antwort aus, verweigert chosenTarget den Start mit dem alten Anhang. */
  function waitForPreview(id: string) {
    const pending = reading.get(id)
    if (!pending) return
    return new Promise<void>((resolve) => {
      const timer = setTimeout(finish, LIST_WAIT_MS)
      function finish() {
        clearTimeout(timer)
        pending?.waiting.delete(finish)
        resolve()
      }
      pending.waiting.add(finish)
    })
  }
  /** PR-Auftrag und Übergabe gehören nur zu genau dieser Zuordnung und diesem Anhang.
   * Solange die jüngste Liste aussteht, kann das angezeigte Ziel schon überholt sein (122). */
  function chosenTarget(session: string, id: string) {
    const chosen = targetOf(session)
    if (!chosen || chosen.contextId !== id || blocks(session)) return undefined
    const present = contexts.stillPresent(id)
    return () => {
      const current = targetOf(session)
      return (
        !pendingList &&
        !reading.has(id) &&
        present() &&
        !sending.has(session) &&
        !blocks(session) &&
        current?.contextId === id &&
        current.instance === chosen.instance &&
        current.account === chosen.account &&
        current.updated === chosen.updated &&
        current.attached?.revision === chosen.attached?.revision &&
        current.attached?.digest === chosen.attached?.digest
      )
    }
  }
  /** Ein anderes Schreibziel wählen: Der Startort bleibt, wo er war; der bisherige Stand gilt als früher zugeordnet. */
  const retarget = (session: string, id: string) => attach(session, id, false)
  /** „Ohne Kontext“ oder Anhang entfernen: Startort bleibt, nichts wird belegt. */
  async function detach(session: string) {
    const pending = linking.get(session)
    pending?.finish?.(false)
    linking.delete(session)
    choices.delete(session)
    if (!pending?.sent && !targetOf(session) && composer(session).kind !== 'removed') return true
    return settle(api.workContexts.detachSession({ session }))
  }
  /** Nach einer Änderung die heutige Fassung neu anhängen; gesendet wird erst mit dem nächsten Auftrag. */
  async function recheck(session: string) {
    const link = targetOf(session)
    return link ? attach(session, link.contextId, link.origin) : false
  }

  /** Der Versand eines Auftrags; mit Anhang nur einmal, danach zeigt die Liste die Verwendung. */
  async function send<R extends { value: unknown } | { reason: string }>(
    input: NativeDraft,
    start: (input: NativeDraft) => Promise<R>
  ) {
    // Ein PR-Auftrag kann nach der Wahl noch auf seine Ansicht warten. Erst hier steht fest, was er senden darf.
    if (blocks(input.sessionId)) return { reason: 'permission-required' as const }
    const workContext = sending.has(input.sessionId) ? undefined : attachedFor(input.sessionId)
    if (!workContext) return start(input)
    sending.add(input.sessionId)
    try {
      return await start({ ...input, workContext })
    } finally {
      await load()
      sending.delete(input.sessionId)
    }
  }

  const refresh = (id: string) => (previews.has(id) || reading.has(id) ? void updatePreview(id) : undefined)
  const follow = followOnce(() => {
    void load()
    return [
      api.workContexts.onSessionsChanged(() => void load()),
      api.workContexts.onChanged(({ id }) => refresh(id)),
      api.workContexts.onAccessChanged(({ id }) => refresh(id)),
      api.workContexts.onStructureChanged(({ id }) => refresh(id)),
      api.workContexts.onLifecycleChanged(({ id }) => refresh(id))
    ]
  })

  return {
    links,
    uses,
    deleted,
    previews,
    forget,
    load,
    preview,
    relation,
    composer,
    attachedFor,
    blocks,
    begin,
    retarget,
    choose,
    chosenTarget,
    waitForPreview,
    detach,
    recheck,
    send,
    follow
  }
})
