/**
 * Das Register der Zugriffe der Agenten-API (agenten-zugriff/07, Q2, Q3, Q9, Q10): erteilte Zugriffe je Halter (Agent
 * oder Client-Token) und Umgebung mit Frist, offene Anfragen und beendete Zugriffe. Die Entscheidung trifft
 * `accessFor` (`shared/agent-api/access.ts`); das Register liefert ihr die Einträge und legt an, was daraus folgt.
 *
 * - Ein Aufruf über der Stufe legt eine offene Anfrage an und antwortet sofort `access-pending`; der Aufruf bleibt
 *   nicht offen. Eine zweite Anfrage desselben Halters in derselben Umgebung zählt nicht doppelt.
 * - Nach Ablauf antwortet der nächste Aufruf `access-expired` und fragt neu an. Nach einem Widerruf fragt das
 *   Register nicht von selbst neu an (`access-revoked`), bis der Nutzer wieder erteilt.
 * - Vorab erteilte Zugriffe (Einstellung `agentApiAccess`) gelten ohne Frist; ein Widerruf beendet sie bis zum
 *   Ende der App und nimmt sie aus der Einstellung. Erst ein neues Erteilen in den Einstellungen gilt wieder.
 * - „Ablehnen“ (agenten-zugriff/17) beendet die offene Anfrage; danach fragt das Register nicht von selbst neu an.
 *   Erteilt der Nutzer weniger als erbeten, gilt der Rest als abgelehnt.
 * - Wen es nicht mehr gibt (`knows`: ein Client ohne gültiges Client-Token), dem erteilt das Register nichts, es fragt
 *   für ihn nicht an und nennt ihn der Oberfläche nicht, auch nicht aus einem alten Eintrag der Einstellung (REL-148).
 * - Fristen laufen über die eingespeiste Uhr; der Zeitgeber beendet einen Zugriff zur Zeit, und jeder Aufruf prüft
 *   die Frist noch einmal selbst.
 *
 * Jede Erteilung und jedes Ende steht im Journal der Erteilungen (`journal`, agenten-zugriff/45, E84): Was eine Stufe gibt,
 * hebt oder verlängert, gilt erst, wenn seine Zeile steht, auch eine niedrigere Stufe mit späterem Ende (M2-82), außer sie
 * ist vorab erteilt und gilt damit schon; was nur nimmt, wirkt immer sofort. Wer eine Stufe ändert, nennt seinen Weg
 * (`GrantingRegister`).
 *
 * Die Ereignisse `access.requested`, `access.granted` und `access.ended` entstehen nur hier. Wer der Oberfläche
 * sagt, dass sich etwas geändert hat, meldet sich mit `onChange` an.
 */
import {
  accessFor,
  covers,
  DEFAULT_ACCESS_DURATION,
  endsLater,
  isRunning,
  untilOf,
  type AccessDuration,
  type AccessEnding,
  type AccessLevel,
  type AccessQuestion,
  type AccessRecord,
  type AccessVerdict,
  type GrantLevel
} from '../../shared/agent-api/access'
import { holderFromKey, holderKey, holderOf, sameHolder, type AccessHolder } from '../../shared/agent-api/caller'
import type { AccessOverview } from '../../shared/agent-api/access-overview'
import type { AbsolutePath } from '../../shared/brands'
import { holdingKey, type GrantFact, type GrantWay } from '../../shared/agent-api/grant-journal'
import { isGain, storedLevels, type PreGrantedAccess } from '../../shared/agent-api/stored-access'
import { sameFolder, type PathPlatform } from '../../shared/path-containment'
import type { Disposable } from '../ports/disposable'
import type { EventSink } from '../ports/event-sink'
import { levelFact, type GrantJournal, type Recorded, type Stored } from './grant-journal'

interface AccessRegisterParts {
  now: () => number
  /** Zeitgeber für das Ende eines Zugriffs; im Test von Hand. */
  timer: (ms: number, done: () => void) => Disposable
  events: EventSink
  platform: PathPlatform
  /** Die vorab erteilten Zugriffe, bei jedem Aufruf neu gelesen (`settings.get('agentApiAccess')`). */
  preGranted: () => PreGrantedAccess
  /**
   * Schreibt einen vorab erteilten Zugriff in das Journal und in die Einstellung; `undefined` nimmt ihn heraus. Mit
   * einem Grund ist die Einstellung unverändert. `revoked`: In diesem Lauf widerrufen; was die Einstellung für den Halter
   * seitdem hält, gilt nicht, und jede Stufe gibt ihm wieder etwas.
   */
  writePreGrant?:
    | ((
        environment: AbsolutePath,
        holder: AccessHolder,
        level: AccessLevel | undefined,
        way?: GrantWay,
        revoked?: boolean
      ) => Stored | void)
    | undefined
  /** Gibt es den Halter in der Umgebung noch? Ohne Angabe jeden. */
  knows?: ((holder: AccessHolder, environment: AbsolutePath) => boolean) | undefined
  /** Das Journal der laufenden Erteilungen; die gespeicherten trägt `writePreGrant` ein. */
  journal?: Pick<GrantJournal, 'give' | 'take'> | undefined
}

/** Das Client-Token ist widerrufen oder gilt für eine andere Umgebung. */
type UnknownClient = { reason: 'unknown-client' }
const unknownClient: UnknownClient = { reason: 'unknown-client' }

/** Ob erteilt ist. */
type GrantOutcome = Recorded | UnknownClient
/** Ob vorab erteilt ist. */
type PreGrantOutcome = Stored | UnknownClient

/**
 * Das Register für die, die eine Stufe ändern (agenten-zugriff/45): Jeder nennt den Weg, auf dem es geschieht. Eine
 * Route oder Verwaltung nimmt es unter diesem Typ, dann übersetzt ein neuer Weg ohne Angabe nicht.
 */
export interface GrantingRegister {
  grant(
    holder: AccessHolder,
    environment: AbsolutePath,
    level: GrantLevel,
    duration: AccessDuration,
    way: GrantWay
  ): GrantOutcome
  preGrant(holder: AccessHolder, environment: AbsolutePath, level: AccessLevel, way: GrantWay): PreGrantOutcome
  decline(holder: AccessHolder, environment: AbsolutePath, way: GrantWay): void
  revoke(holder: AccessHolder, environment: AbsolutePath, way: GrantWay): void
  revokeAllIn(environment: AbsolutePath, way: GrantWay): void
}

/** Was das Tor fragt: Aufrufer, Stufe der Operation und das Fenster, auf das sie zielt. */
type AccessCheck = Omit<AccessQuestion, 'records' | 'now' | 'platform'>

interface Grant {
  level: GrantLevel
  term: AccessDuration
  until: number | 'app'
  expiry: Disposable | undefined
}

/** Alles zu einem Halter in einer Umgebung. */
interface Slot {
  holder: AccessHolder
  environment: AbsolutePath
  grant: Grant | undefined
  pending: GrantLevel | undefined
  /** Seit wann die Anfrage offen ist, für die Karte im Fenster. */
  pendingSince: number
  ended: { level: GrantLevel; ending: AccessEnding } | undefined
  /** Der vorab erteilte Zugriff ist in diesem Lauf widerrufen. */
  preGrantRevoked: boolean
}

export function createAccessRegister(parts: AccessRegisterParts) {
  const { now, events, platform, journal } = parts
  const knows = parts.knows ?? (() => true)
  const slots: Slot[] = []
  const listeners = new Set<() => void>()
  const changed = (): void => {
    for (const listener of [...listeners]) listener()
  }

  /** Der Eintrag des Halters in der Umgebung, nach denselben Regeln für Ordner wie `accessFor`. */
  const findSlot = (holder: AccessHolder, environment: string): Slot | undefined =>
    slots.find((slot) => sameHolder(slot.holder, holder) && sameFolder(slot.environment, environment, platform))

  function slotOf(holder: AccessHolder, environment: AbsolutePath): Slot {
    const found = findSlot(holder, environment)
    if (found) return found
    const slot: Slot = {
      holder,
      environment,
      grant: undefined,
      pending: undefined,
      pendingSince: 0,
      ended: undefined,
      preGrantRevoked: false
    }
    slots.push(slot)
    return slot
  }

  /** Die Slots der Umgebung, deren Halter es noch gibt. */
  const slotsIn = (environment: AbsolutePath): Slot[] =>
    slots.filter((slot) => sameFolder(slot.environment, environment, platform) && knows(slot.holder, environment))

  /**
   * Die vorab erteilten Zugriffe der Einstellung, ohne die in diesem Lauf widerrufenen; auch die eines Unbekannten. Steht
   * ein Ordner in zwei Schreibweisen in der Einstellung (von Hand), gilt je Halter einmal die höhere Stufe, auch in Liste
   * und „Beenden“.
   */
  function storedRecords(): AccessRecord[] {
    return [...storedLevels(parts.preGranted(), platform).values()].flatMap(({ holder: key, environment, level }) => {
      const holder = holderFromKey(key)
      if (!holder || level === 'off' || findSlot(holder, environment)?.preGrantRevoked) return []
      return [{ state: 'granted' as const, holder, environment, level, until: 'app' as const }]
    })
  }

  /** Die vorab erteilten Zugriffe als laufende Einträge, nur für Halter, die es noch gibt. */
  const preGrantedRecords = (): AccessRecord[] =>
    storedRecords().filter(({ holder, environment }) => knows(holder, environment))

  /** Alle Einträge: vorab erteilt, dann je Halter das letzte Ende, der laufende Zugriff und die offene Anfrage. */
  function records(): AccessRecord[] {
    const live = slots.flatMap(({ holder, environment, grant, pending, ended }): AccessRecord[] => [
      ...(ended ? [{ state: 'ended' as const, holder, environment, ...ended }] : []),
      ...(grant ? [{ state: 'granted' as const, holder, environment, level: grant.level, until: grant.until }] : []),
      ...(pending ? [{ state: 'pending' as const, holder, environment, level: pending }] : [])
    ])
    return [...preGrantedRecords(), ...live]
  }

  /** Das Ende der laufenden Erteilung als Eintrag des Journals; ohne laufende keiner. */
  const endFact = ({ holder, environment, grant }: Slot, way: GrantWay | undefined): GrantFact[] =>
    grant ? [{ kind: 'ended', holder: holderKey(holder), environment, level: grant.level, term: grant.term, way }] : []

  /** Ein Ende melden; abgelehnt endet nur die Anfrage, ein laufender niedrigerer Zugriff bleibt. */
  function end(slot: Slot, ending: AccessEnding, level: GrantLevel, way?: GrantWay): void {
    if (ending === 'declined') {
      journal?.take({ kind: 'declined', holder: holderKey(slot.holder), environment: slot.environment, level, way })
    } else {
      journal?.take(...endFact(slot, way))
      slot.grant?.expiry?.dispose()
      slot.grant = undefined
    }
    slot.ended = { level, ending }
    events.publish('access.ended', { environment: slot.environment, holder: slot.holder, level, ending })
    changed()
  }

  /** Ist die Frist der laufenden Erteilung um? */
  function isDue({ holder, environment, grant }: Slot): boolean {
    if (!grant) return false
    const { level, until } = grant
    return !isRunning({ state: 'granted', holder, environment, level, until }, now())
  }

  /** Beendet einen Zugriff, dessen Frist um ist; der Zeitgeber kann zu spät kommen. */
  function expireIfDue(slot: Slot): void {
    if (slot.grant && isDue(slot)) end(slot, 'expired', slot.grant.level, 'expired')
  }

  function request(slot: Slot, level: GrantLevel): void {
    if (slot.pending && covers(slot.pending, level)) return
    slot.pending = level
    slot.pendingSince = now()
    events.publish('access.requested', { environment: slot.environment, holder: slot.holder, level })
    changed()
  }

  /** Der vorab erteilte Zugriff des Halters in der Umgebung; auch der eines Unbekannten, damit `revoke` ihn beendet. */
  const preGrantOf = (holder: AccessHolder, environment: string): AccessRecord | undefined =>
    storedRecords().find(
      (record) => sameHolder(record.holder, holder) && sameFolder(record.environment, environment, platform)
    )

  /**
   * „Beenden“; dabei fällt auch eine offene Anfrage weg. Enden ein laufender und ein vorab erteilter Zugriff, bleibt
   * als Ende die höhere Stufe stehen: Sonst fragte ein Aufruf über der niedrigeren gleich wieder an. Gemeldet wird
   * immer, auch wenn nur die Anfrage wegfiel.
   */
  function revoke(holder: AccessHolder, environment: AbsolutePath, way?: GrantWay): void {
    const slot = slotOf(holder, environment)
    slot.pending = undefined
    let fromGrant: Slot['ended']
    if (slot.grant) {
      end(slot, 'revoked', slot.grant.level, way)
      fromGrant = slot.ended
    }
    const preGranted = preGrantOf(holder, environment)
    if (!preGranted) {
      if (!fromGrant) changed()
      return
    }
    slot.preGrantRevoked = true
    end(slot, 'revoked', preGranted.level)
    if (fromGrant && covers(fromGrant.level, preGranted.level)) slot.ended = fromGrant
    // Zuletzt: Das Schreiben sagt die Änderung gleich weiter, und ein Strom soll dann schon das Ende finden (STROM-3).
    parts.writePreGrant?.(slot.environment, holder, undefined, way)
  }

  /**
   * Was in der Umgebung gilt und offen ist, für die Oberfläche (Ticket 17): je Halter ein Eintrag mit der höheren
   * Stufe aus Anfrage und Einstellung; `preGranted`, wenn die Einstellung sie gibt.
   */
  function overview(environment: AbsolutePath): AccessOverview {
    for (const slot of slots) expireIfDue(slot)
    const here = slotsIn(environment)
    const preGrants = preGrantedRecords().filter((record) => sameFolder(record.environment, environment, platform))
    const live = here.flatMap(({ holder, grant }) =>
      grant ? [{ holder, level: grant.level, until: grant.until }] : []
    )
    const grants = [
      ...live.map((one) => {
        const pre = preGrants.find((record) => sameHolder(record.holder, one.holder))
        return pre && !covers(one.level, pre.level)
          ? { holder: one.holder, level: pre.level, until: 'app' as const, preGranted: true }
          : { ...one, preGranted: false }
      }),
      ...preGrants
        .filter((record) => !live.some((one) => sameHolder(one.holder, record.holder)))
        .map((record) => ({ holder: record.holder, level: record.level, until: 'app' as const, preGranted: true }))
    ]
    const requests = here.flatMap(({ holder, pending, pendingSince }) =>
      pending ? [{ holder, level: pending, since: pendingSince }] : []
    )
    return { grants, requests }
  }

  /**
   * Trägt eine laufende Erteilung ein, bevor sie gilt. Ist die Stufe höher als die laufende oder endet sie später, gilt sie
   * nur mit Zeile; sonst nimmt sie nur etwas weg und gilt auch ohne. Später endet nicht, was schon vorab erteilt ist.
   */
  function recordGrant(slot: Slot, { level, term, until }: Omit<Grant, 'expiry'>, way: GrantWay | undefined): Recorded {
    if (!journal) return { ok: true }
    const { holder, environment, grant: running } = slot
    const fact = levelFact({ holder: holderKey(holder), environment, level, term, way }, running?.level)
    const lasts = (from: Grant): boolean =>
      endsLater(until, from.until) && isGain(level, preGrantOf(holder, environment)?.level)
    if (!running || isGain(level, running.level) || lasts(running)) return journal.give(fact)
    journal.take(fact)
    return { ok: true }
  }

  return {
    /** Fragt `accessFor` und legt bei fehlender Stufe die offene Anfrage an; antwortet sofort. */
    check(question: AccessCheck): AccessVerdict {
      const holder = holderOf(question.caller)
      for (const slot of slots) if (sameHolder(slot.holder, holder)) expireIfDue(slot)
      const verdict = accessFor({ ...question, records: records(), now: now(), platform })
      if ('ok' in verdict || !verdict.askable) return verdict
      // Das Token endete, während der Aufruf lief: keine Anfrage, die niemand mehr nutzen könnte.
      if (!knows(holder, question.environment)) return { reason: 'access-revoked', askable: false }
      request(slotOf(holder, question.environment), question.required)
      return verdict.reason === 'no-access' ? { reason: 'access-pending', askable: false } : verdict
    },

    /**
     * Gilt der Zugriff eines laufenden Stroms noch (agenten-zugriff/38)? Dieselbe Entscheidung wie `check`, ohne jede
     * Wirkung: keine Anfrage, kein Ende, kein Ereignis. Darum darf auch ein Zuhörer von `onChange` hier fragen. Eine
     * offene Anfrage zählt nicht mit: Sie erklärt nicht, warum der Zugriff endete.
     */
    peek(question: AccessCheck): AccessVerdict {
      const settled = records().filter(({ state }) => state !== 'pending')
      return accessFor({ ...question, records: settled, now: now(), platform })
    },

    /**
     * „Erteilen“: die Stufe für die Frist; eine offene Anfrage, die sie deckt, ist damit erledigt. Nie für Unbekannte.
     * Mit einem Grund ist nichts geändert.
     */
    grant(
      holder: AccessHolder,
      environment: AbsolutePath,
      level: GrantLevel,
      duration = DEFAULT_ACCESS_DURATION,
      way?: GrantWay
    ): GrantOutcome {
      if (!knows(holder, environment)) return unknownClient
      const slot = slotOf(holder, environment)
      expireIfDue(slot)
      const until = untilOf(duration, now())
      const recorded = recordGrant(slot, { level, term: duration, until }, way)
      if ('reason' in recorded) return recorded
      slot.grant?.expiry?.dispose()
      const grant: Grant = { level, term: duration, until, expiry: undefined }
      if (until !== 'app') grant.expiry = parts.timer(Math.max(until - now(), 0) + 1, () => expireIfDue(slot))
      slot.grant = grant
      // Weniger als erbeten: Der Rest gilt als abgelehnt, das Register fragt dafür nicht von selbst neu an.
      slot.ended =
        slot.pending && !covers(level, slot.pending) ? { level: slot.pending, ending: 'declined' } : undefined
      slot.pending = undefined
      events.publish('access.granted', { environment, holder, level, duration })
      changed()
      return recorded
    },

    /**
     * Was dagegen spricht, dass das Terminal (`minimap token`, Rückfrage von `minimap serve`) die Stufe erteilt (E262,
     * E270), oder `undefined`; ändert nichts. Eine
     * offene Anfrage bis zu dieser Stufe erfüllt `grant`. „Aus“ zählt nur, wenn es in der Einstellung steht: Ohne Eintrag
     * hat ein Client auch nichts, doch das hat niemand entschieden. Danach gleich `grant` rufen, ohne `await` dazwischen.
     */
    grantBlockedBy(
      holder: AccessHolder,
      environment: AbsolutePath,
      level: GrantLevel
    ): 'access-higher' | 'access-off' | 'request-higher' | undefined {
      const slot = findSlot(holder, environment)
      if (slot) expireIfDue(slot)
      const held = [slot?.grant, preGrantOf(holder, environment)]
      if (held.some((one) => one && !covers(level, one.level))) return 'access-higher'
      const at = holdingKey({ holder: holderKey(holder), environment }, platform)
      if (storedLevels(parts.preGranted(), platform).get(at)?.level === 'off') return 'access-off'
      return slot?.pending && !covers(level, slot.pending) ? 'request-higher' : undefined
    },

    /** „Ablehnen“: Die offene Anfrage endet; bis zum nächsten Erteilen fragt das Register dafür nicht neu an. */
    decline(holder: AccessHolder, environment: AbsolutePath, way?: GrantWay): void {
      const slot = findSlot(holder, environment)
      if (!slot?.pending) return
      const level = slot.pending
      slot.pending = undefined
      end(slot, 'declined', level, way)
    },

    /**
     * Vorab erteilen aus den Einstellungen: schreibt die Stufe in die Einstellung; ein Widerruf oder eine Ablehnung
     * in diesem Lauf gilt damit nicht mehr. Kein Ereignis, wie für alles Vorab-Erteilte. Nie für Unbekannte: Die Liste
     * eines Fensters kann noch offen sein, wenn der Client widerrufen wird. Mit einem Grund ist nichts geändert.
     */
    preGrant(holder: AccessHolder, environment: AbsolutePath, level: AccessLevel, way?: GrantWay): PreGrantOutcome {
      if (!knows(holder, environment)) return unknownClient
      const slot = slotOf(holder, environment)
      const { preGrantRevoked, ended, pending } = slot
      slot.preGrantRevoked = false
      if (slot.ended && slot.ended.ending !== 'expired') slot.ended = undefined
      // Die Stufe deckt die offene Anfrage: Die Karte geht.
      if (slot.pending && covers(level, slot.pending)) slot.pending = undefined
      // Vor dem Schreiben, denn das meldet die Änderung schon; mit einem Grund gilt alles wie zuvor, auch die Karte.
      const written = parts.writePreGrant?.(slot.environment, holder, level, way, preGrantRevoked) ?? { ok: true }
      if ('reason' in written) {
        Object.assign(slot, { preGrantRevoked, ended, pending })
        changed()
        return written
      }
      // „Aus“ heißt auch: Was gerade läuft, endet (wie „Beenden“, nur ohne die Einstellung zu sperren).
      if (level === 'off' && slot.grant) end(slot, 'revoked', slot.grant.level, way)
      else changed()
      return written
    },

    /** „Beenden“: Der Zugriff des Halters in der Umgebung endet sofort, auch ein vorab erteilter. */
    revoke,

    /** Beendet alles des Halters in jeder Umgebung, auch offene Anfragen (Widerruf eines Tokens, Ticket 15). */
    endAllOf(holder: AccessHolder): void {
      const environments = new Set([
        ...slots.filter((slot) => sameHolder(slot.holder, holder)).map((slot) => slot.environment),
        ...storedRecords()
          .filter((record) => sameHolder(record.holder, holder))
          .map((record) => record.environment)
      ])
      for (const environment of environments) revoke(holder, environment, 'token-revoked')
    },

    /**
     * „Alle beenden“: jeder laufende Zugriff in der Umgebung, auch vorab erteilte und die Unbekannter: Ist die Datei der
     * Client-Tokens gerade nicht lesbar, gälten sie sonst nach dem nächsten Start wieder.
     */
    revokeAllIn(environment: AbsolutePath, way?: GrantWay): void {
      for (const slot of slots) if (sameFolder(slot.environment, environment, platform)) slot.pending = undefined
      for (const slot of slots) expireIfDue(slot)
      const held = [...slots.filter(({ grant }) => grant), ...storedRecords()]
      const here = held.filter((one) => sameFolder(one.environment, environment, platform))
      const holders = new Map(here.map(({ holder }) => [holderKey(holder), holder]))
      for (const holder of holders.values()) revoke(holder, environment, way)
      changed()
    },

    overview,

    /** Wen das Register in der Umgebung kennt und wen es noch gibt, auch nach Ablehnen oder Beenden: für „Vorab erteilt“. */
    holdersIn(environment: AbsolutePath): AccessHolder[] {
      return slotsIn(environment).map((slot) => slot.holder)
    },

    /** Hört jede Änderung: Anfrage, Erteilen, Ablehnen, Ende, vorab erteilter Zugriff. Gibt das Abmelden zurück. */
    onChange(listener: () => void): Disposable {
      listeners.add(listener)
      return { dispose: () => void listeners.delete(listener) }
    },

    /** Ein vorab erteilter Zugriff änderte sich von außen (Einstellung gesetzt): nur weitersagen. */
    preGrantsChanged: changed,

    /** Was gerade gilt und offen ist, für die Oberfläche (Ticket 17); beendete Zugriffe stehen nicht darin. */
    current(): AccessRecord[] {
      for (const slot of slots) expireIfDue(slot)
      return records().filter((record) => record.state !== 'ended')
    },

    /** Ende der App: Zeitgeber aus, ohne Ereignisse; was noch lief, endet im Journal. */
    dispose(): void {
      journal?.take(...slots.flatMap((slot) => endFact(slot, isDue(slot) ? 'expired' : 'core-ended')))
      for (const slot of slots) slot.grant?.expiry?.dispose()
      slots.length = 0
      listeners.clear()
    }
  }
}

export type AccessRegister = ReturnType<typeof createAccessRegister>
