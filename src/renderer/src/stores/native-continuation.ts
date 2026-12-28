/**
 * Fortsetzung in einem neuen Chat (M15, Ticket 70; D07, D22, D37, D41, ADR 0031). Öffnet einen nativen
 * Chat ohne Auftrag am Ort des Quellchats, macht den Stand zu dessen Schreibziel ohne Anhang und
 * bindet den bestätigten Übergabetext. Ohne Stand steht der Text nur im Eingabefeld. Gesendet wird
 * hier nichts; Quellchat und Arbeitsstand bleiben, wie sie sind. Die Bindungen hält der Hauptprozess.
 */
import { defineStore } from 'pinia'
import { shallowRef } from 'vue'
import type { SessionId } from '../../../shared/brands'
import { pathPlatformFor, sameFolder } from '../../../shared/path-containment'
import type { Continuation, ContinuationMaterial } from '../../../shared/work-contexts/continuations'
import type { DerivationSource } from '../../../shared/work-contexts/derivations'
import { api } from '../app/api'
import { followOnce } from '../composables/use-followers'
import { latest } from '../util/latest'
import { useNativeChatStore } from './native-chat'
import { useNativeStartStore } from './native-start'
import { useRightSidebarStore } from './right-sidebar'
import { useWorkContextSessionsStore } from './work-context-sessions'
import { useWorkContextsStore } from './work-contexts'

/** Was der Nutzer im Dialog bestätigt. */
interface ContinuationRequest {
  source: string
  instance: string
  cwd: string
  text: string
  /** Mit Arbeitsstand: der redigierte Text und die Grundlage des gelesenen Materials. */
  context?: { id: string; basis: DerivationSource } | undefined
}
type Opened = { session: SessionId } | { failure: 'open' } | { failure: 'bind' | 'unverified'; session: SessionId }
/** Wie beim Chat der Seitenleiste wartet das Fenster nur begrenzt auf die Liste. */
const LIST_WAIT_MS = 10_000
/** Der leere Entwurf eines neuen Chats mit dem Übergabetext; gesichert, damit er einen Neustart übersteht. */
const savedText = (text: string) => ({ revision: crypto.randomUUID(), text, quote: '', references: [], items: [] })

export const useNativeContinuationStore = defineStore('native-continuation', () => {
  const items = shallowRef<Continuation[]>([])
  const chat = useNativeChatStore()
  const native = useNativeStartStore()
  const list = useWorkContextsStore()
  const contexts = useWorkContextSessionsStore()
  const platform = pathPlatformFor(api.host.id)

  const nextList = latest()
  const dialogs = new Set<(id: string) => void>()
  /** Bindungen warten auf eine tatsächlich übernommene Liste. Eine überholte Anfrage kann zuletzt enden. */
  const checking = new Set<{ id: string; finish: (read: boolean) => void }>()
  function resumeChecks(read: boolean, deleted?: string) {
    for (const check of checking) {
      if (deleted === undefined || check.id === deleted) check.finish(read)
    }
  }
  /** Eine neuere Liste übernimmt die Prüfung, ohne die Wartefrist der Bindung zu verlängern. */
  function checkList(id: string) {
    return new Promise<boolean>((resolve) => {
      const check = { id, finish }
      const timer = setTimeout(() => finish(false), LIST_WAIT_MS)
      function finish(read: boolean) {
        clearTimeout(timer)
        checking.delete(check)
        resolve(read)
      }
      checking.add(check)
      void load()
    })
  }

  /** Auch der noch unbestätigte Text eines geöffneten Dialogs kann aus dem gelöschten Stand stammen. */
  function onForget(listener: (id: string) => void): () => void {
    dialogs.add(listener)
    return () => dialogs.delete(listener)
  }
  function forget(id: string) {
    items.value = items.value.filter((item) => item.contextId !== id)
    resumeChecks(false, id)
    for (const clear of dialogs) clear(id)
  }
  /** Eine ältere Liste darf weder gelöschte Texte noch bereits überholte Bindungen zurückbringen (122). */
  function load() {
    const current = nextList()
    return list.withDeletions(async (gone) => {
      const reply = await api.workContextContinuations.list().catch(() => undefined)
      if (!current()) return
      const read = reply && 'value' in reply ? reply.value : undefined
      items.value = read ? read.filter((item) => !gone.has(item.contextId)) : []
      if (current()) resumeChecks(read !== undefined)
    })
  }
  const of = (session: string) => items.value.find((item) => item.session === session)
  async function material(id: string): Promise<ContinuationMaterial | undefined> {
    const valid = list.stillPresent(id)
    const reply = await api.workContextContinuations.material({ id }).catch(() => undefined)
    return valid() && reply && 'value' in reply ? reply.value : undefined
  }
  /** Erfolg erst, wenn der Chat den bestätigten Text nach dem Neulesen noch trägt (122). */
  async function bind(
    session: string,
    source: string,
    text: string,
    context: { id: string; basis: DerivationSource }
  ): Promise<boolean | 'unverified'> {
    const valid = list.stillPresent(context.id)
    const reply = await api.workContextContinuations
      .bind({ id: context.id, session, source, text, basis: context.basis })
      .catch(() => undefined)
    if (!valid()) return false
    const read = await checkList(context.id)
    if (!valid() || !reply || 'reason' in reply) return false
    if (!read) return 'unverified'
    const saved = of(session)
    return saved?.contextId === context.id && saved.source === source && saved.text === text.trim()
  }
  /** Vor jeder Bindung im neuen Chat zählt das zuletzt gelesene Schreibziel, auch bei A → B → A.
   * Die Prüfung gilt bis zum Aufruf der Bindung. Ein späterer Zielwechsel lässt die Übergabe bestehen. */
  async function attachTarget(session: string, id: string) {
    const valid = list.stillPresent(id)
    const current = contexts.composer(session)
    let linked = current.kind === 'link' && current.link.contextId === id
    if (!linked) {
      const reply = await api.workContexts
        .attachSession({ contextId: id, session, origin: true })
        .catch(() => undefined)
      linked = !!reply && 'value' in reply
    }
    // Auch beim erneuten Klick auf das angezeigte Ziel kann dessen letzte Meldung noch ausstehen.
    await contexts.load()
    const chosen = linked && valid() ? contexts.chosenTarget(session, id) : undefined
    if (chosen) await contexts.waitForPreview(id)
    return chosen
  }
  /** Öffnet nur am Ort des Quellchats und nur, wenn der Stand nach der Ordnerabfrage noch da ist. */
  async function openEmptyChat({ cwd, instance }: ContinuationRequest, valid: () => boolean) {
    const folders = await api.native.folders().catch(() => undefined)
    if (!folders || !('value' in folders)) return undefined
    const folder = folders.value.find((item) => sameFolder(item.path, cwd, platform))
    if (!folder || !valid()) return undefined
    const reply = await native.open(folder.key, instance).catch(() => undefined)
    return reply && 'value' in reply ? reply.value.snapshot.sessionId : undefined
  }
  /** Ein neuer Chat ohne Auftrag; erst danach Schreibziel und Bindung, nichts davon sendet. */
  async function open(request: ContinuationRequest): Promise<Opened> {
    const { context } = request
    const valid = context ? list.stillPresent(context.id) : () => true
    const session = await openEmptyChat(request, valid)
    if (session === undefined) return { failure: 'open' }
    if (context) {
      if (!valid() || !(await attachTarget(session, context.id))?.()) return { failure: 'bind', session }
      const saved = await bind(session, request.source, request.text, context)
      if (saved !== true) return { failure: saved === false ? 'bind' : saved, session }
    } else {
      chat.draftFor(session).text = request.text
      await chat
        .saveDraft({ sessionId: session, previous: null, draft: savedText(request.text) })
        .catch(() => undefined)
    }
    await show(session, valid)
    if (!valid()) return { failure: 'bind', session }
    return { session }
  }
  /** Der Wechsel in der Seitenleiste würde auch den Dialog im bisherigen Chat schließen (122). */
  async function show(session: string, valid: () => boolean) {
    const sidebar = useRightSidebarStore()
    const row = (await api.native.overview()).sessions.find((item) => item.id === session)
    if (row && valid()) await sidebar.showSession(row)
  }
  /** Neu prüfen: der heute bestätigte Text an denselben Chat. */
  const recheck = (session: string, source: string, text: string, context: { id: string; basis: DerivationSource }) =>
    bind(session, source, text, context)
  async function drop(session: string) {
    const reply = await api.workContextContinuations.drop({ session }).catch(() => undefined)
    await load()
    return !!reply && 'value' in reply
  }
  /** Eine gesperrte oder ungewiss übermittelte Übergabe hält den Auftrag an, bis der Nutzer neu prüft oder sie entfernt. */
  const blocks = (session: string) => {
    const found = of(session)
    if (!found) return false
    return found.outcome === 'unclear' || (!found.outcome && !!found.blocked)
  }
  /** Ein Versandversuch des Chats; danach Ausgang oder Sperre seiner Übergabe neu lesen. */
  async function after<T>(session: string, send: () => Promise<T>): Promise<T | { reason: 'wrong-request' }> {
    if (blocks(session)) return { reason: 'wrong-request' }
    try {
      return await send()
    } finally {
      if (of(session)) await load()
    }
  }
  const follow = followOnce(() => {
    void load()
    return [
      api.workContextContinuations.onChanged(() => void load()),
      api.workContexts.onSessionsChanged(() => void load())
    ]
  })
  return { items, load, of, material, forget, onForget, open, attachTarget, recheck, show, drop, blocks, after, follow }
})
