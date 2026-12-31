/**
 * Das Workflow-Board, Schreiben von Tickets und Features: Änderungen mit
 * Schutz gegen gleichzeitige Änderungen von außen, Verschieben mit
 * „Rückgängig“, Schließen, Archivieren, Status, Einstellen und Wiederbeleben,
 * Anlegen, und Sessions an Tickets und Features verknüpfen.
 */
import { defineStore } from 'pinia'
import { ref, shallowRef } from 'vue'
import type { PendingLink } from '../../../shared/contract/workflow'
import { columnOf, workingIds } from '../../../shared/workflow/board'
import type { Feature, ManualStatus, Ticket, BoardTicketChange } from '../../../shared/workflow/model'
import { api } from '../app/api'
import { m } from '../composables/use-i18n'
import { errorText, fileProblemMessage } from '../errors/readable-error'
import { reportError } from '../errors/report-error'
import { isFeatureLink, type BoardLink, type TicketLink } from '../sessions/dialog-preset'
import { describeChange, statusLabel } from '../workflow/ticket-words'
import type { PendingChange } from '../workflow/ticket-view'
import { samePending, withWaiting } from '../../../shared/workflow/pending-links'
import { relinkSteps, sessionOwners } from '../workflow/link-ticket'
import { pendingNotice } from '../workflow/workflow-notices'
import { NOTICE_TTL, useNoticesStore } from './notices'
import { useSessionsStore } from './sessions'
import { useWorkflowNavigationStore } from './workflow-navigation'
import { useWorkflowNoticesStore, type WorkflowNotice } from './workflow-notices'
import { useWorkflowStateStore } from './workflow-state'
import type { SessionId } from '../../../shared/brands'

/** Wo und wie ein Ort heißt. */
interface Place {
  path: string
  label: string
}

export const useWorkflowWritesStore = defineStore('workflow-writes', () => {
  const state = useWorkflowStateStore()
  const boardNotices = useWorkflowNoticesStore()
  const navigation = useWorkflowNavigationStore()
  const notices = useNoticesStore()
  const sessions = useSessionsStore()

  /** Das letzte Verschieben, für „Rückgängig“. */
  const lastMove = shallowRef<{ path: string; from: string; to: string }>()
  /** Tickets, an denen gerade geschrieben wird: keine zweite Änderung am selben Ticket. */
  const saving = ref(new Set<string>())
  const isBusy = (path: string): boolean => saving.value.has(path)
  /**
   * Sessions, deren Verknüpfung nach dem Start scheiterte. Der Hauptprozess
   * hält sie je Umgebung, damit sie ein Neuladen des Fensters überstehen.
   */
  const failedLinks = shallowRef<PendingLink[]>([])

  /** Die gescheiterten Verknüpfungen eines Tickets. */
  const failedLinksOf = (path: string): PendingLink[] => failedLinks.value.filter((link) => link.path === path)

  const findTicket = (path: string): Ticket | undefined => state.tickets.find((one) => one.path === path)

  /** Setzt den Stand eines Tickets sofort, bis der Wächter den Ordner neu gelesen hat. */
  function replaceTicket(next: Ticket): void {
    const current = state.snapshot
    if (!current) return
    state.snapshot = { ...current, tickets: current.tickets.map((one) => (one.path === next.path ? next : one)) }
  }

  /** Meldet eine nicht gespeicherte Änderung: in den Details, wenn das Ticket offen ist, sonst unter dem Kopf des Boards. */
  function reportPending(waiting: PendingChange): void {
    if (waiting.path === state.ticketPath) {
      boardNotices.showNotice('ticket', pendingNotice(waiting))
      return
    }
    const found = findTicket(waiting.path)
    const id = found ? `#${found.number}` : waiting.path
    const text = m().workflow.pending
    if (state.view === 'board') {
      boardNotices.notifyBoard(
        text.elsewhere(id, waiting.description),
        true,
        boardNotices.action('board', 'openTicket', text.openTicket, () => navigation.openTicket(waiting.path))
      )
    } else {
      notices.showNotice(text.elsewhere(id, waiting.description))
    }
  }

  /** Legt ein Ticket an; das Ergebnis und die Fehler deutet der Dialog. */
  function writeTicket(
    request: Parameters<typeof api.workflow.createTicket>[0]
  ): ReturnType<typeof api.workflow.createTicket> {
    return api.workflow.createTicket(request)
  }

  /** Legt ein Feature an; das Ergebnis und die Fehler deutet der Dialog. */
  function writeFeature(
    request: Parameters<typeof api.workflow.createFeature>[0]
  ): ReturnType<typeof api.workflow.createFeature> {
    return api.workflow.createFeature(request)
  }

  /** Ändert Titel und Beschreibung eines Features; das Ergebnis und die Fehler deutet der Dialog. */
  function saveFeature(
    request: Parameters<typeof api.workflow.editFeature>[0]
  ): ReturnType<typeof api.workflow.editFeature> {
    return api.workflow.editFeature(request)
  }

  /** Merkt sich eine nicht gespeicherte Änderung und meldet sie. */
  function keepPending(waiting: PendingChange): false {
    state.setPending(waiting.path, waiting)
    reportPending(waiting)
    return false
  }

  /**
   * Schreibt eine Änderung. Hat sich die Datei geändert, bleibt sie, wie sie
   * ist: Die Ansicht zeigt den neuen Stand, die Änderung bleibt zum erneuten
   * Anwenden stehen; ebenso nach einem Fehler beim Schreiben. `true`, wenn sie
   * geschrieben ist. `success`: der Hinweis danach, auf Wunsch mit Aktion.
   */
  async function update(path: string, change: BoardTicketChange, success?: string | WorkflowNotice): Promise<boolean> {
    const current = findTicket(path)
    if (!current) return false
    if (saving.value.has(path)) {
      boardNotices.reportFor(path, m().workflow.ticket.saving, false)
      return false
    }
    boardNotices.clearSuccess()
    saving.value.add(path)
    const description = (): string => describeChange(change, state.columnTitle)
    try {
      const result = await api.workflow.update({ path, hash: current.hash, change })
      const text = m().workflow.ticket
      if (result.kind === 'saved') {
        replaceTicket(result.ticket)
        state.setPending(path, undefined)
        const notice = typeof success === 'string' ? { text: success, error: false } : success
        if (path === state.ticketPath) boardNotices.showNotice('ticket', notice)
        return true
      }
      if (result.kind === 'changed') {
        if (result.ticket) replaceTicket(result.ticket)
        return keepPending({ path, change, reason: 'changed', description: description() })
      }
      if (result.kind === 'refused') {
        // Eine Ablehnung ist kein Fehler: Nichts ist kaputt, die Änderung geht nur nicht.
        boardNotices.reportFor(path, text.refused[result.reason], true, true)
        return false
      }
      return keepPending({
        path,
        change,
        reason: 'failed',
        description: description(),
        message: fileProblemMessage(result)
      })
    } catch (error) {
      return keepPending({ path, change, reason: 'failed', description: description(), message: errorText(error) })
    } finally {
      saving.value.delete(path)
    }
  }

  /** Die zurückgestellte Änderung auf den aktuellen Stand anwenden; ohne `path` die des offenen Tickets. */
  function reapply(path = state.ticketPath): void {
    const waiting = path ? state.pending.get(path) : undefined
    if (!waiting) return
    state.setPending(waiting.path, undefined)
    if (waiting.path === state.ticketPath) boardNotices.showNotice('ticket', undefined)
    void update(waiting.path, waiting.change)
  }

  /** Die zurückgestellte Änderung verwerfen; ohne `path` die des offenen Tickets. */
  function discardConflict(path = state.ticketPath): void {
    if (!path) return
    state.setPending(path, undefined)
    if (path === state.ticketPath) boardNotices.showNotice('ticket', undefined)
  }

  /**
   * Verschiebt ein Ticket. Danach bietet der Hinweis „Rückgängig“ an: in den
   * Details, wenn das Ticket offen ist, sonst unter dem Kopf des Boards.
   */
  async function moveTicket(path: string, stage: string): Promise<boolean> {
    const found = findTicket(path)
    if (!found || !state.config) return false
    const from = columnOf(found, state.config)
    if (from === stage) return false
    const where = path === state.ticketPath ? 'ticket' : 'board'
    const notice: WorkflowNotice = {
      text: m().workflow.board.moved(`#${found.number}`, state.columnTitle(stage)),
      error: false,
      action: boardNotices.action(where, 'undoMove', m().workflow.undo.action, () => void undoMove())
    }
    const done = await update(path, { kind: 'stage', stage }, notice)
    if (!done) return false
    lastMove.value = { path, from, to: stage }
    if (where === 'board') boardNotices.showNotice('board', notice)
    return true
  }

  /** Setzt das letzte Verschieben zurück, wenn das Ticket noch in der Zielspalte steht. */
  async function undoMove(): Promise<boolean> {
    const move = lastMove.value
    const found = move && findTicket(move.path)
    if (!move || !found || !state.config) return false
    lastMove.value = undefined
    if (columnOf(found, state.config) !== move.to) return false
    const done = await update(
      move.path,
      { kind: 'stage', stage: move.from },
      m().workflow.undo.undone(`#${found.number}`, state.columnTitle(move.from))
    )
    if (done && move.path !== state.ticketPath)
      boardNotices.notifyBoard(m().workflow.undo.undone(`#${found.number}`, state.columnTitle(move.from)))
    return done
  }

  /** Session-ID ans Ticket, auf Wunsch neue Spalte; ändert sich die Datei gleichzeitig, einmal mit dem neuen Stand. */
  async function ticketLinkWritten(link: TicketLink & { sessionId: SessionId }): Promise<boolean> {
    const { sessionId, stage, linked } = link
    const change: BoardTicketChange = { kind: 'linkSession', sessionId, stage, linked }
    const first = await ticketLinkAttempt(link.path, change)
    return first === 'again' ? (await ticketLinkAttempt(link.path, change)) === 'saved' : first === 'saved'
  }

  /** Ein Versuch: `again`, wenn sich das Ticket inzwischen geändert hat und der neue Stand da ist. */
  async function ticketLinkAttempt(path: string, change: BoardTicketChange): Promise<'saved' | 'again' | 'failed'> {
    const current = findTicket(path)
    if (!current) return 'failed'
    const result = await api.workflow.update({ path, hash: current.hash, change }).catch(() => undefined)
    const next = result?.kind === 'saved' || result?.kind === 'changed' ? result.ticket : undefined
    if (next) replaceTicket(next)
    if (result?.kind === 'saved') return 'saved'
    return next ? 'again' : 'failed'
  }

  /** Session-ID ans Feature selbst (sessions/54); der Hauptprozess ergänzt auf dem Stand der Datei. */
  async function featureLinkWritten(id: string, sessionId: SessionId): Promise<boolean> {
    const result = await api.workflow.linkFeatureSession({ feature: id, sessionId }).catch(() => undefined)
    if (result?.kind !== 'saved') return false
    patchFeature(id, (one) =>
      one.sessions.includes(sessionId) ? one : { ...one, sessions: [...one.sessions, sessionId] }
    )
    return true
  }

  /** Sofort im Baum, bis der Wächter `spec.md` neu gelesen hat: das Feature `id` mit `change` im Stand des Boards. */
  function patchFeature(id: string, change: (feature: Feature) => Feature): void {
    const current = state.snapshot
    if (!current) return
    state.snapshot = { ...current, features: current.features.map((one) => (one.id === id ? change(one) : one)) }
  }

  /** Was sich das Fenster über eine gescheiterte Verknüpfung merkt. */
  function pendingOf(link: BoardLink & { sessionId: SessionId }): PendingLink | undefined {
    if (!isFeatureLink(link)) {
      const { sessionId, path, stage, linked } = link
      return { sessionId, path, ...(stage && { stage }), ...(linked && { linked }) }
    }
    const feature = state.features.find(({ id }) => id === link.feature)
    return feature && { sessionId: link.sessionId, path: feature.path, feature: true }
  }

  /**
   * Nach dem Start: Session-ID ans Ticket, auf Wunsch neue Spalte, oder ans
   * Feature. Ändert sich die Datei gleichzeitig, versucht die App es mit dem
   * neuen Stand: Die Verknüpfung ergänzt nur. Scheitert es, merkt sich der
   * Hauptprozess sie zum Wiederholen. `true`, wenn sie geschrieben ist.
   */
  /**
   * Schreibt eine Verknüpfung. Scheitert sie, merkt sich der Store sie zum
   * Wiederholen; beim Umhängen (`remember: false`) nicht, denn dort bleibt die
   * alte Verknüpfung stehen und ein späteres Wiederholen hinge sie doppelt an.
   */
  async function writeLink(wished: BoardLink & { sessionId: SessionId }, remember = true): Promise<boolean> {
    const link = isFeatureLink(wished) ? wished : withWaiting(wished, failedLinks.value)
    const done = isFeatureLink(link)
      ? await featureLinkWritten(link.feature, link.sessionId)
      : await ticketLinkWritten(link)
    if (done) {
      const place = pendingOf(link)
      if (place && failedLinks.value.some((one) => samePending(one, place))) discardLink(place)
      // Der Hinweis auf eine gescheiterte Verknüpfung stimmt nicht mehr, wenn keine mehr wartet.
      if (!failedLinks.value.length) notices.closeKind('link-failed')
      return true
    }
    const remembered = remember ? pendingOf(link) : undefined
    if (!remembered) {
      if (!remember) notices.showNotice(m().workflow.links.relinkFailed)
      return false
    }
    failedLinks.value = [...failedLinks.value.filter((one) => !samePending(one, remembered)), remembered]
    api.workflow.rememberLink(remembered)
    notices.show({ kind: 'link-failed', tone: 'error', text: m().workflow.ticket.linkFailed, ttl: NOTICE_TTL.window })
    return false
  }

  /** Alle IDs, unter denen eine Session verknüpft sein kann: die heutige und frühere (`replaces`). */
  function linkIdsOf(sessionId: SessionId): SessionId[] {
    const known = sessions.sessions?.find(({ id }) => id === sessionId)
    return [sessionId, ...(known?.replaces ?? [])]
  }

  /** Wo und wie ein Ort heißt: „#03“ für ein Ticket, der Name für ein Feature; `undefined`, wenn es ihn nicht gibt. */
  function placeOf(target: BoardLink): Place | undefined {
    if (!isFeatureLink(target)) {
      const found = findTicket(target.path)
      return found && { path: found.path, label: `#${found.number}` }
    }
    const found = state.features.find(({ id }) => id === target.feature)
    return found && { path: found.path, label: found.title }
  }

  /** Ob die Session unter einer dieser IDs an diesem Ort arbeitet, nicht bloß mit ihm verknüpft ist. */
  function worksAt(place: BoardLink, ids: readonly SessionId[]): boolean {
    const found = isFeatureLink(place) ? undefined : findTicket(place.path)
    return !!found && workingIds(found).some((id) => ids.includes(id))
  }

  /** Löst die Session von einem Ort; ein Ticket über `update` (meldet selbst), ein Feature über den Hauptprozess. */
  async function unlinkFrom(owner: BoardLink, ids: SessionId[]): Promise<boolean> {
    if (!isFeatureLink(owner)) return update(owner.path, { kind: 'unlinkSession', sessionIds: ids })
    const result = await api.workflow
      .unlinkFeatureSession({ feature: owner.feature, sessionIds: ids })
      .catch(() => undefined)
    if (result?.kind !== 'saved') return false
    patchFeature(owner.feature, (one) => ({ ...one, sessions: one.sessions.filter((id) => !ids.includes(id)) }))
    return true
  }

  /**
   * Verknüpft eine Session von Hand mit einem Ticket oder Feature, ohne die
   * Spalte zu ändern: aus „Verknüpfen …“, dem Kontextmenü und durch Ziehen im
   * Baum (sessions/54, sessions/55). Ihre anderen Verknüpfungen bleiben
   * (remote-control/536); nur die an `from` geht, unter jeder ihrer IDs und
   * erst, wenn die neue steht. Ohne `target` löst es allein `from`. An einem
   * Ticket ist sie dann bloß verknüpft; kommt sie von einem, an dem sie
   * arbeitet, arbeitet sie am neuen weiter. `true`, wenn alles geschrieben ist.
   */
  async function relinkSession(sessionId: SessionId, target?: BoardLink, from?: BoardLink): Promise<boolean> {
    const place = target && placeOf(target)
    if (target && !place) return false
    const ids = linkIdsOf(sessionId)
    const { add, drop } = relinkSteps(sessionOwners(ids, state.tickets, state.features), target, from)
    const works = !!drop && worksAt(drop, ids)
    // Dort bloß verknüpft: Sonst arbeitete sie nach dem Umzug an keinem von beiden.
    const onto = add ?? (works && target && !isFeatureLink(target) && !worksAt(target, ids) ? target : undefined)
    const linked = works ? undefined : (true as const)
    if (onto && !(await writeLink({ ...onto, ...('path' in onto && { linked }), sessionId }, !drop))) return false
    const links = m().workflow.links
    if (drop && !(await unlinkFrom(drop, ids))) {
      notices.showNotice(links.unlinkFailed)
      return false
    }
    reportRelinked(place, !!add || !!drop, drop && placeOf(drop))
    return true
  }

  /** Sagt nach dem Umhängen, wo die Session jetzt hängt, oder ohne neuen Ort, wovon sie gelöst ist. */
  function reportRelinked(place: Place | undefined, changed: boolean, left: Place | undefined): void {
    const links = m().workflow.links
    if (place && changed) boardNotices.reportFor(place.path, links.linked(place.label), false)
    else if (!place && left) notices.showNotice(links.unlinked(left.label))
  }

  /** Eine gescheiterte Verknüpfung nicht mehr versuchen. */
  function discardLink({ sessionId, path }: Pick<PendingLink, 'sessionId' | 'path'>): void {
    failedLinks.value = failedLinks.value.filter((link) => !samePending(link, { sessionId, path }))
    api.workflow.forgetLink({ sessionId, path })
  }

  function retryLink(link: Pick<PendingLink, 'sessionId' | 'path'>): void {
    const waiting = failedLinks.value.find((one) => samePending(one, link))
    if (!waiting) return
    if (!waiting.feature) return void writeLink(waiting)
    const feature = state.features.find(({ path }) => path === waiting.path)
    if (feature) void writeLink({ feature: feature.id, sessionId: waiting.sessionId })
  }

  function archiveTicket(path: string): Promise<boolean> {
    const found = findTicket(path)
    return found
      ? update(path, { kind: 'archive' }, m().workflow.ticket.archived(`#${found.number}`))
      : Promise.resolve(false)
  }

  function restoreTicket(path: string): Promise<boolean> {
    const found = findTicket(path)
    return found
      ? update(path, { kind: 'restore' }, m().workflow.ticket.restored(`#${found.number}`))
      : Promise.resolve(false)
  }

  /** Schließt ein Ticket. Der Hinweis danach bietet „Wieder öffnen“ an. */
  function resolveTicket(path: string): Promise<boolean> {
    const found = findTicket(path)
    if (!found) return Promise.resolve(false)
    const where = path === state.ticketPath ? 'ticket' : 'board'
    const notice: WorkflowNotice = {
      text: m().workflow.ticket.resolved(`#${found.number}`),
      error: false,
      action: boardNotices.action(where, 'reopen', m().workflow.reopen.action, () => void reopenTicket(path))
    }
    return update(path, { kind: 'resolve' }, notice).then((done) => {
      if (done && where === 'board') boardNotices.showNotice('board', notice)
      return done
    })
  }

  /** Öffnet ein geschlossenes Ticket wieder: mit dem Status vor dem Schließen (`resolved_from`), sonst `needs-triage`. */
  function reopenTicket(path: string): Promise<boolean> {
    const found = findTicket(path)
    return found
      ? update(path, { kind: 'reopen' }, m().workflow.reopen.done(`#${found.number}`))
      : Promise.resolve(false)
  }

  /**
   * Setzt den Status von Hand (workflow-board/43): ein Kommentar hinter dem
   * Statuswort bleibt, `stage` entfällt, die Karte folgt dem Status in seine
   * Spalte. Geschlossene und archivierte Tickets und eingestellte Features
   * lehnt der Hauptprozess ab.
   */
  function setStatus(path: string, status: ManualStatus): Promise<boolean> {
    const found = findTicket(path)
    if (!found) return Promise.resolve(false)
    return update(
      path,
      { kind: 'status', status },
      m().workflow.statusMenu.done(`#${found.number}`, statusLabel(status))
    ).then((done) => {
      if (done && path !== state.ticketPath)
        boardNotices.notifyBoard(m().workflow.statusMenu.done(`#${found.number}`, statusLabel(status)))
      return done
    })
  }

  /**
   * Stellt das Feature ein (`reason`, auch leer) oder belebt es wieder
   * (`undefined`; mit `restoreTickets` bekommen die Tickets ihren Status aus
   * `sunset_from` zurück). `ok`, wenn `spec.md` geschrieben ist; sonst steht in
   * `message`, was der Dialog selbst zeigt. Ein Erfolg erscheint unter dem
   * Kopf des Boards.
   */
  async function setSunset(
    id: string,
    reason: string | undefined,
    options: { restoreTickets?: boolean } = {}
  ): Promise<{ ok: boolean; message?: string }> {
    const text = m().workflow
    const reviving = reason === undefined
    try {
      const result = await api.workflow.sunsetFeature({
        feature: id,
        reason,
        ...(reviving && options.restoreTickets ? { restoreTickets: true } : {})
      })
      if (result.kind === 'saved') {
        // Was das offene Ticket zuletzt meldete, stimmt danach nicht mehr.
        boardNotices.showNotice('ticket', undefined)
        boardNotices.notifyBoard(
          !reviving
            ? text.sunset.done(result.tickets)
            : options.restoreTickets
              ? text.board.revivedRestored(result.tickets)
              : text.board.revived
        )
        return { ok: true }
      }
      if (result.kind === 'refused') return { ok: false, message: text.sunset[result.reason] }
      return {
        ok: false,
        message: reviving
          ? text.restore.failed(fileProblemMessage(result), result.tickets)
          : text.sunset.failed(fileProblemMessage(result), result.tickets)
      }
    } catch (error) {
      reportError(reviving ? 'Feature wiederbeleben' : 'Feature einstellen', error)
      return {
        ok: false,
        message: reviving ? text.restore.failed(errorText(error), 0) : text.sunset.failed(errorText(error), 0)
      }
    }
  }

  /** Belebt ein Feature wieder; `restoreTickets` setzt die beim Einstellen verworfenen Tickets zurück. */
  function revive(id: string, options: { restoreTickets: boolean }): Promise<{ ok: boolean; message?: string }> {
    return setSunset(id, undefined, options)
  }

  return {
    isBusy,
    replaceTicket,
    update,
    reapply,
    discardConflict,
    lastMove,
    moveTicket,
    undoMove,
    archiveTicket,
    restoreTicket,
    resolveTicket,
    reopenTicket,
    setStatus,
    setSunset,
    revive,
    writeTicket,
    writeFeature,
    saveFeature,
    failedLinks,
    failedLinksOf,
    writeLink,
    relinkSession,
    linkIdsOf,
    discardLink,
    retryLink
  }
})
