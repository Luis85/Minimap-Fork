/**
 * Die Prüftab-Freigaben je Fenster (design-studio/20, Q19, S10, Konzept §8):
 * „Prüftab freigeben“ bindet den Prüftab des Fensters an die Identität der
 * Session (ihren jüngsten Grant) mit Umfang und Ablauf; die Schritte des
 * Werkzeugs laufen dann in diesem Tab. Die Freigabe endet mit „Widerrufen“,
 * Ablauf (höchstens 15 Minuten), Schließen oder Absturz des Prüftabs, dem Ende
 * des Fensters (Schließen, Neu laden, Wechsel der Umgebung) und dem Ende der
 * Identität (Crash der Session, neuer Start). Das Ende des Fensters beendet nur
 * die Freigabe: Die Identität gehört der Session, `report_result` schreibt weiter
 * in die Umgebung ihres Starts (S10). Freigeben geht nur im Fenster dieser Umgebung.
 * Danach geht keine Eingabe mehr in den Prüftab: Das Gateway weist ab, und
 * direkt vor jeder Eingabe fragt der Schritt noch einmal nach.
 *
 * Bindung je Aufruf (agent-driven-interactions/62): Ein Schritt gilt nur unter der
 * Freigabe, unter der er begann (`serial`), auch vor der Rückgabe; ein verspätetes
 * Ergebnis geht weder an den Agenten noch als Beleg an den Auftrag. Ein Verweis
 * gilt nur, wenn ihn der letzte Ausschnitt dieser Freigabe nannte: Eine neue
 * Freigabe, ein anderer Grant oder ein neues Dokument erben keine alten Verweise.
 * `dev_close` beendet mit der Freigabe auch den Prüftab dieses Grants.
 */
import type { AbsolutePath, SessionId } from '../../shared/brands'
import type { BrowserHostEvent } from '../../shared/browser'
import { studioCheck, type ApproveResult } from '../../shared/contract/studio-check'
import type { CheckEvidence, CheckScope, CheckTabState, CheckTool } from '../../shared/studio/check-tab'
import { asObject } from '../../shared/util/as-object'
import type { StudioRefusal } from '../../shared/studio/studio-refusal'
import { publish } from '../page/publish'
import type { Disposable } from '../ports/disposable'
import type { WindowConnection } from '../ports/connection'
import type { ToolGrant } from './tool-gateway'
import type { StudioTool } from './tool'

type Owner = Pick<WindowConnection, 'id' | 'pageId' | 'isClosed' | 'send'>
type Answer = { ok: true; result?: unknown } | { reason: StudioRefusal }

interface CheckApprovalParts {
  tool: Pick<StudioTool, 'grantOf' | 'approvals' | 'recordCheck'>
  /** Der Prüftab mit dieser Kennung und sein Fenster; `undefined` für jeden anderen Tab. */
  checkTab(tabId: string): { owner: Pick<WindowConnection, 'pageId'> } | undefined
  /** Schließt den Prüftab des Fensters (`dev_close`). */
  closeTab?: ((owner: Owner, tabId: string) => Promise<void>) | undefined
  /** Ein Schritt im Prüftab (`createCheckRun` im Browser-Studio). */
  run(
    tabId: string,
    root: AbsolutePath,
    tool: CheckTool,
    input: unknown,
    allowed: () => boolean
  ): Promise<{ ok: true; result: unknown; evidence?: CheckEvidence | undefined } | { reason: StudioRefusal }>
  /** Ereignisse der Gäste: Schließen und Absturz des Prüftabs beenden die Freigabe. */
  onHostEvent(listener: (event: BrowserHostEvent) => void): Disposable
  /** Das Ende des Fensterbereichs (Schließen, Neu laden, Wechsel der Umgebung). */
  onScopeEnd(owner: Owner, done: () => void): void
  /** Zeitgeber für das Ende einer Freigabe; im Test von Hand. */
  timer?: (ms: number, done: () => void) => Disposable
  /** Die Uhr für den Zeitgeber; im Test dieselbe wie die des Gateways. */
  now?: () => number
}

interface Entry {
  owner: Owner
  session: SessionId
  tabId: string
  grantId: string
  scope: CheckScope
  expiry: Disposable | undefined
  /** Die Verweise, die der letzte Ausschnitt unter dieser Freigabe nannte. */
  refs: Set<string>
}

/** Die Verweise aus dem Ergebnis eines Ausschnitts. */
function refsOf(result: unknown): Set<string> {
  const { elements } = asObject(result)
  const refs = new Set<string>()
  if (Array.isArray(elements))
    for (const element of elements) {
      const { ref } = asObject(element)
      if (typeof ref === 'string') refs.add(ref)
    }
  return refs
}

/** Ob ein Verweis in der Eingabe (falls das Werkzeug einen nimmt) aus dem letzten Ausschnitt stammt. */
function knownRef(entry: Entry, input: unknown): boolean {
  const { ref } = asObject(input)
  return typeof ref !== 'string' || entry.refs.has(ref)
}

/** Der Auftrag (ho-…), dem ein Beleg gilt. */
function taskIn(input: unknown): string | undefined {
  const { task } = asObject(input)
  return typeof task === 'string' ? task : undefined
}

const defaultTimer = (ms: number, done: () => void): Disposable => {
  const handle = setTimeout(done, ms)
  handle.unref?.()
  return { dispose: () => clearTimeout(handle) }
}

export function createCheckApprovals(parts: CheckApprovalParts) {
  const { tool } = parts
  const timer = parts.timer ?? defaultTimer
  const now = parts.now ?? Date.now
  /** Je Fenster höchstens eine Freigabe, auch eine beendete (ihr Ende steht als Wort da). */
  const byOwner = new Map<number, Entry>()
  /** Fenster, deren Ende schon angemeldet ist. */
  const watched = new Set<number>()

  function stateOf(entry: Entry | undefined): CheckTabState | null {
    if (!entry) return null
    const approval = tool.approvals.approval(entry.grantId)
    if (!approval) return null
    return {
      session: entry.session,
      tabId: entry.tabId,
      scope: approval.scope,
      state: approval.state,
      expiresAt: approval.expiresAt,
      ...(approval.end && { end: approval.end })
    }
  }

  function send(entry: Entry): void {
    publish(entry.owner, studioCheck.changed, stateOf(entry))
  }

  const entryOfGrant = (grantId: string): Entry | undefined =>
    [...byOwner.values()].find((entry) => entry.grantId === grantId)

  function watchScope(owner: Owner): void {
    if (watched.has(owner.pageId)) return
    watched.add(owner.pageId)
    parts.onScopeEnd(owner, () => {
      watched.delete(owner.pageId)
      const entry = byOwner.get(owner.pageId)
      byOwner.delete(owner.pageId)
      entry?.expiry?.dispose()
      // Der Prüftab schließt mit dem Bereich; die Identität der Session bleibt (S10).
      if (entry) tool.approvals.endApproval(entry.grantId, 'tab')
    })
  }

  const listening = parts.onHostEvent((event) => {
    if (event.kind !== 'closed' && event.kind !== 'crashed') return
    for (const entry of byOwner.values())
      if (entry.tabId === event.tabId) tool.approvals.endApproval(entry.grantId, 'tab')
  })

  return {
    state: (owner: Pick<WindowConnection, 'pageId'>): CheckTabState | null => stateOf(byOwner.get(owner.pageId)),
    /**
     * „Freigeben“: nur der Prüftab dieses Fensters, nur auf einer gebundenen Identität der Session,
     * die in `environment` (der Umgebung des Fensters) gestartet wurde.
     */
    approve(
      owner: Owner,
      input: { session: SessionId; tabId: string; scope: CheckScope },
      environment: AbsolutePath | undefined
    ): ApproveResult {
      if (parts.checkTab(input.tabId)?.owner.pageId !== owner.pageId) return { reason: 'no-check-tab' }
      const grantId = environment && tool.grantOf(input.session, environment)
      if (!grantId) return { reason: 'no-identity' }
      const previous = byOwner.get(owner.pageId)
      if (previous && previous.grantId !== grantId) tool.approvals.endApproval(previous.grantId, 'revoked')
      previous?.expiry?.dispose()
      const approved = tool.approvals.approve(grantId, input.scope)
      if ('reason' in approved) return { reason: 'no-identity' }
      const entry: Entry = { owner, ...input, grantId, expiry: undefined, refs: new Set() }
      entry.expiry = timer(Math.max(approved.expiresAt - now(), 0) + 1, () => send(entry))
      byOwner.set(owner.pageId, entry)
      watchScope(owner)
      send(entry)
      return { ok: true }
    },
    /** „Widerrufen“. */
    revoke(owner: Pick<WindowConnection, 'pageId'>): void {
      const entry = byOwner.get(owner.pageId)
      if (entry) tool.approvals.endApproval(entry.grantId, 'revoked')
    },
    /** Das Gateway meldet das Ende einer Freigabe: Das Fenster zeigt es als Wort. */
    ended(grant: ToolGrant): void {
      const entry = entryOfGrant(grant.id)
      if (!entry) return
      entry.expiry?.dispose()
      send(entry)
    },
    /**
     * Ein Schritt des Werkzeugs unter der Freigabe `serial`; der Beleg geht an den Auftrag. Ein Verweis, den
     * der letzte Ausschnitt dieser Freigabe nicht nannte, ist alt; ohne Eingabe in die Seite.
     */
    async check(grant: ToolGrant, name: CheckTool, input: unknown, serial: number): Promise<Answer> {
      const entry = entryOfGrant(grant.id)
      if (!entry) return { reason: 'no-check-tab' }
      if (!knownRef(entry, input)) return { ok: true, result: { failed: 'stale-document' } }
      const answer = await parts.run(
        entry.tabId,
        grant.environment,
        name,
        input,
        () => tool.approvals.stepRefusal(grant.id, name, serial) === undefined
      )
      // Vor der Rückgabe noch einmal: Ein Ergebnis nach Widerruf, Ablauf oder neuer Freigabe geht nicht hinaus.
      const late = tool.approvals.stepRefusal(grant.id, name, serial)
      if (late) return { reason: late }
      if (byOwner.get(entry.owner.pageId) !== entry) return { reason: 'approval-revoked' }
      if ('reason' in answer) return answer
      if (name === 'check_snapshot') entry.refs = refsOf(answer.result)
      if (answer.evidence) tool.recordCheck(grant, taskIn(input), answer.evidence)
      return { ok: true, result: answer.result }
    },
    /**
     * `dev_close`: Die Freigabe dieses Grants endet als Widerruf, sein Prüftab schließt; die Identität bleibt.
     * Eine schon beendete Freigabe lässt den Prüftab beim Nutzer.
     */
    close(grantId: string): void {
      const entry = entryOfGrant(grantId)
      if (!entry || tool.approvals.approval(grantId)?.state !== 'active') return
      tool.approvals.endApproval(grantId, 'revoked')
      void parts.closeTab?.(entry.owner, entry.tabId)
    },
    dispose(): void {
      listening.dispose()
      for (const entry of byOwner.values()) entry.expiry?.dispose()
      byOwner.clear()
    }
  }
}

export type CheckApprovals = ReturnType<typeof createCheckApprovals>
