/**
 * Das Register der Zugriffe der Agenten-API (agenten-zugriff/07, Q2, Q3, Q9, Q10): Freigaben je Halter (Agent
 * oder Client-Token) und Umgebung mit Frist, offene Anfragen und beendete Freigaben. Die Entscheidung trifft
 * `accessFor` (`shared/agent-api/access.ts`); das Register liefert ihr die Einträge und legt an, was daraus folgt.
 *
 * - Ein Aufruf über der Stufe legt eine offene Anfrage an und antwortet sofort `access-pending`; der Aufruf bleibt
 *   nicht offen. Eine zweite Anfrage desselben Halters in derselben Umgebung zählt nicht doppelt.
 * - Nach Ablauf antwortet der nächste Aufruf `access-expired` und fragt neu an. Nach einem Widerruf fragt das
 *   Register nicht von selbst neu an (`access-revoked`), bis der Nutzer wieder erteilt.
 * - Vorab erteilte Freigaben (Einstellung `agentApiAccess`) gelten ohne Frist; ein Widerruf beendet sie bis zum
 *   Ende der App.
 * - Fristen laufen über die eingespeiste Uhr; der Zeitgeber beendet eine Freigabe zur Zeit, und jeder Aufruf prüft
 *   die Frist noch einmal selbst.
 *
 * Die Ereignisse `access.requested`, `access.granted` und `access.ended` entstehen nur hier.
 */
import {
  accessFor,
  covers,
  DEFAULT_ACCESS_DURATION,
  isRunning,
  untilOf,
  type AccessEnding,
  type AccessLevel,
  type AccessQuestion,
  type AccessRecord,
  type AccessVerdict,
  type GrantLevel
} from '../../shared/agent-api/access'
import { holderFromKey, holderKey, holderOf, sameHolder, type AccessHolder } from '../../shared/agent-api/caller'
import { absolutePath, type AbsolutePath } from '../../shared/brands'
import { folderKey, type PathPlatform } from '../../shared/path-containment'
import type { Disposable } from '../ports/disposable'
import type { EventSink } from '../ports/event-sink'

/** Vorab erteilte Freigaben, wie die Einstellung `agentApiAccess` sie hält: Umgebung → Halter → Stufe. */
export type PreGrantedAccess = Readonly<Record<string, Readonly<Record<string, AccessLevel>>>>

export interface AccessRegisterParts {
  now: () => number
  /** Zeitgeber für das Ende einer Freigabe; im Test von Hand. */
  timer: (ms: number, done: () => void) => Disposable
  events: EventSink
  platform: PathPlatform
  /** Die vorab erteilten Freigaben, bei jedem Aufruf neu gelesen (`settings.get('agentApiAccess')`). */
  preGranted: () => PreGrantedAccess
}

/** Was das Tor fragt: Aufrufer, Stufe der Operation und das Fenster, auf das sie zielt. */
export type AccessCheck = Omit<AccessQuestion, 'records' | 'now' | 'platform'>

interface Grant {
  level: GrantLevel
  until: number | 'app'
  expiry: Disposable | undefined
}

/** Alles zu einem Halter in einer Umgebung. */
interface Slot {
  holder: AccessHolder
  environment: AbsolutePath
  grant: Grant | undefined
  pending: GrantLevel | undefined
  ended: { level: GrantLevel; ending: AccessEnding } | undefined
  /** Die vorab erteilte Freigabe ist in diesem Lauf widerrufen. */
  preGrantRevoked: boolean
}

const holderFields = (holder: AccessHolder) =>
  holder.kind === 'agent'
    ? { holder: 'agent' as const, agent: holder.agentId }
    : { holder: 'client' as const, client: holder.clientId }

export function createAccessRegister(parts: AccessRegisterParts) {
  const { now, events, platform } = parts
  const slots = new Map<string, Slot>()

  const slotKey = (holder: AccessHolder, environment: string): string =>
    `${holderKey(holder)}\n${folderKey(environment, platform)}`

  function slotOf(holder: AccessHolder, environment: AbsolutePath): Slot {
    const key = slotKey(holder, environment)
    const found = slots.get(key)
    if (found) return found
    const slot: Slot = {
      holder,
      environment,
      grant: undefined,
      pending: undefined,
      ended: undefined,
      preGrantRevoked: false
    }
    slots.set(key, slot)
    return slot
  }

  /** Die vorab erteilten Freigaben als laufende Einträge, ohne die in diesem Lauf widerrufenen. */
  function preGrantedRecords(): AccessRecord[] {
    return Object.entries(parts.preGranted()).flatMap(([folder, byHolder]) =>
      Object.entries(byHolder).flatMap(([key, level]): AccessRecord[] => {
        const holder = holderFromKey(key)
        if (!holder || level === 'off') return []
        const environment = absolutePath(folder)
        if (slots.get(slotKey(holder, environment))?.preGrantRevoked) return []
        return [{ state: 'granted', holder, environment, level, until: 'app' }]
      })
    )
  }

  /** Alle Einträge: vorab erteilt, dann je Halter das letzte Ende, die laufende Freigabe und die offene Anfrage. */
  function records(): AccessRecord[] {
    const live = [...slots.values()].flatMap(({ holder, environment, grant, pending, ended }): AccessRecord[] => [
      ...(ended ? [{ state: 'ended' as const, holder, environment, ...ended }] : []),
      ...(grant ? [{ state: 'granted' as const, holder, environment, level: grant.level, until: grant.until }] : []),
      ...(pending ? [{ state: 'pending' as const, holder, environment, level: pending }] : [])
    ])
    return [...preGrantedRecords(), ...live]
  }

  function end(slot: Slot, ending: AccessEnding, level: GrantLevel): void {
    slot.grant?.expiry?.dispose()
    slot.grant = undefined
    slot.ended = { level, ending }
    events.publish('access.ended', { environment: slot.environment, ...holderFields(slot.holder), level, ending })
  }

  /** Beendet eine Freigabe, deren Frist um ist; der Zeitgeber kann zu spät kommen. */
  function expireIfDue(slot: Slot): void {
    const grant = slot.grant
    if (!grant) return
    const record: AccessRecord = { state: 'granted', holder: slot.holder, environment: slot.environment, ...grant }
    if (!isRunning(record, now())) end(slot, 'expired', grant.level)
  }

  function request(slot: Slot, level: GrantLevel): void {
    if (slot.pending && covers(slot.pending, level)) return
    slot.pending = level
    events.publish('access.requested', { environment: slot.environment, ...holderFields(slot.holder), level })
  }

  return {
    /** Fragt `accessFor` und legt bei fehlender Stufe die offene Anfrage an; antwortet sofort. */
    check(question: AccessCheck): AccessVerdict {
      const holder = holderOf(question.caller)
      for (const slot of slots.values()) if (sameHolder(slot.holder, holder)) expireIfDue(slot)
      const verdict = accessFor({ ...question, records: records(), now: now(), platform })
      if ('ok' in verdict || !verdict.askable) return verdict
      request(slotOf(holder, question.environment), question.required)
      return verdict.reason === 'no-access' ? { reason: 'access-pending', askable: false } : verdict
    },

    /** „Erteilen“: die Stufe für die Frist; eine offene Anfrage, die sie deckt, ist damit erledigt. */
    grant(
      holder: AccessHolder,
      environment: AbsolutePath,
      level: GrantLevel,
      duration = DEFAULT_ACCESS_DURATION
    ): void {
      const slot = slotOf(holder, environment)
      slot.grant?.expiry?.dispose()
      const until = untilOf(duration, now())
      const grant: Grant = { level, until, expiry: undefined }
      if (until !== 'app') grant.expiry = parts.timer(Math.max(until - now(), 0), () => expireIfDue(slot))
      slot.grant = grant
      slot.ended = undefined
      if (slot.pending && covers(level, slot.pending)) slot.pending = undefined
      events.publish('access.granted', { environment, ...holderFields(holder), level, duration })
    },

    /** „Beenden“: Die Freigabe des Halters in der Umgebung endet sofort, auch eine vorab erteilte. */
    revoke(holder: AccessHolder, environment: AbsolutePath): void {
      const slot = slotOf(holder, environment)
      slot.pending = undefined
      if (slot.grant) end(slot, 'revoked', slot.grant.level)
      const key = slotKey(holder, environment)
      const preGranted = preGrantedRecords().find((record) => slotKey(record.holder, record.environment) === key)
      if (!preGranted) return
      slot.preGrantRevoked = true
      end(slot, 'revoked', preGranted.level)
    },

    /** Beendet alles des Halters in jeder Umgebung, auch offene Anfragen (Widerruf eines Tokens, Ticket 15). */
    endAllOf(holder: AccessHolder): void {
      const environments = new Set([
        ...[...slots.values()].filter((slot) => sameHolder(slot.holder, holder)).map((slot) => slot.environment),
        ...preGrantedRecords()
          .filter((record) => sameHolder(record.holder, holder))
          .map((record) => record.environment)
      ])
      for (const environment of environments) this.revoke(holder, environment)
    },

    /** Was gerade gilt und offen ist, für die Oberfläche (Ticket 17); beendete Freigaben stehen nicht darin. */
    current(): AccessRecord[] {
      for (const slot of slots.values()) expireIfDue(slot)
      return records().filter((record) => record.state !== 'ended')
    },

    /** Ende der App: Zeitgeber aus, ohne Ereignisse. */
    dispose(): void {
      for (const slot of slots.values()) slot.grant?.expiry?.dispose()
      slots.clear()
    }
  }
}

export type AccessRegister = ReturnType<typeof createAccessRegister>

/** Der Zeitgeber der App: hält den Prozess nicht am Leben. */
export function appTimer(ms: number, done: () => void): Disposable {
  const handle = setTimeout(done, ms)
  handle.unref?.()
  return { dispose: () => clearTimeout(handle) }
}
