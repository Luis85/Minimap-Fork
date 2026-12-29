/**
 * Die gekoppelten Geräte von Remote Control als Teil des Kerns (agenten-zugriff/59, E136, E149, E169, E207): Bestand im
 * Profil (Port `DeviceFile`), jede Kopplung und jedes Recht dazu im Journal der Erteilungen. Beides trägt Rechte; ändern
 * kann sie nur der Mensch am Fenster (`devices.*`, `./devices/handlers.ts`), koppeln nur, wer seinen Einmalcode kennt.
 *
 * - **Was gibt** (`pair`, `setRights` mit `true`): erst die Zeile, dann die Datei, dann gilt es. Scheitert eines, gilt es
 *   nicht, und die Zeile wird zurückgenommen.
 * - **Was nimmt** (`revoke`, `revokeAll`, `setRights` mit `false`): gilt sofort, auch wenn sich nichts schreiben lässt. Es
 *   gewinnt gegen jede Kopplung und Erteilung, die währenddessen noch geschrieben wird. Für den nächsten Start genügt eines
 *   von beidem, Zeile oder Datei; fehlt beides, nennt es `unsaved`.
 * - **Was nimmt, solange der Bestand nicht bekannt ist**, etwa aus einem Fenster mit einer älteren Liste: Es bleibt für die
 *   Kennung vorgemerkt (`owed`), heißt ungespeichert, und der nächste Abgleich, der das Journal lesen kann, trägt
 *   es ein, bevor ein Gerät gilt. Ist nur das Journal nicht lesbar, geht der Entzug bis dahin in den gelesenen Bestand, und
 *   dort nur er; ab dann ist er gespeichert, und die Vormerkung fürs Journal bleibt.
 * - **Abgleich** (`check`): beim Start und bei jedem Einschalten gilt vom Bestand nur, was das Journal deckt
 *   (`src/shared/agent-api/device-stand.ts`). Lässt sich eines von beiden nicht lesen, gilt kein Gerät.
 * - **Nie über Ungelesenes hinweg:** Solange der Bestand hier nicht bekannt ist, ersetzt ihn niemand: Es koppelt keines, und
 *   ein ungespeicherter Entzug wartet auf den nächsten Abgleich, der ihn lesen kann. Ausgenommen sind ein kaputter
 *   Bestand, den ohnehin niemand mehr liest (er bleibt als Sicherung), und „Alle Geräte entfernen“.
 *
 * Die Grenze steht in ADR 0054: Journal und Bestand liegen im selben Profil. Der Abgleich macht einen fremden Eintrag
 * unwirksam und sichtbar, er schützt nicht vor einem Prozess im Konto, der beide fälscht (E84).
 *
 * Gehalten wird nur der Hash eines Tokens; den Klartext gibt `pair` genau einmal zurück, und kein Protokoll nennt beides.
 */
import { createHash, randomBytes, randomUUID, timingSafeEqual } from 'node:crypto'
import { coveredDevices } from '../../shared/agent-api/device-stand'
import {
  DEVICE_LIFETIME_MS,
  DEVICE_RIGHTS,
  type DeviceNotice,
  type DeviceRight,
  type DeviceRights
} from '../../shared/agent-api/devices'
import type { GrantFact } from '../../shared/agent-api/grant-journal'
import { createSerially } from '../../shared/util/serially'
import type { DeviceFile, OldDevices, StoredDevice } from '../ports/devices'
import type { Disposable } from '../ports/disposable'
import type { Logger } from '../ports/logger'
import type { PairedDevice, PairedDevices } from '../ports/remote-control'
import { withCode } from '../ports/write-failure'
import type { GrantJournal } from './grant-journal'

/** So viele Geräte sind höchstens zugleich gekoppelt. */
const MAX_DEVICES = 16

const OPERATION = 'agent-api.devices'

/** Ein Gerät, wie das Fenster es zeigt: ohne Hash. */
type DeviceEntry = Omit<StoredDevice, 'hash' | 'pairedAt'>

/** Die Zeilen eines Entzugs für das Gerät, dessen Hash erst feststeht, wenn es bekannt ist. */
type FactsOf = (device: { device: string; hash: string }) => GrantFact[]

/** Was gilt, aber den nächsten Start nicht überlebte. */
type Withdrawal = 'removal-unsaved' | 'right-unsaved'

/** Was einem Gerät genommen wird; `change` gibt seinen Eintrag danach, bei einem entfernten Gerät keinen. */
interface Loss {
  readonly id: string
  readonly reason: Withdrawal
  readonly change: (device: StoredDevice) => StoredDevice[]
  readonly factsOf: FactsOf
}

interface DeviceParts {
  file: DeviceFile
  /** Das Journal der Erteilungen; an ihm hängt, was gilt. */
  journal: Pick<GrantJournal, 'give' | 'take' | 'owes' | 'devices'>
  now: () => number
  log: Pick<Logger, 'warn' | 'error'>
  /** Wer hört, dass sich ein Gerät änderte: die eine Form der Zustandsquellen, vom Zusammenbau. */
  changes: { on(listener: () => void): Disposable; emit(): void }
}

/** So lange wartet der Ablauf einer Kopplung höchstens an einem Stück: Im Ruhezustand steht der Zeitgeber still. */
const EXPIRY_CHECK_MS = 60_000

const ok = { ok: true } as const
const hashOf = (token: string): Buffer => createHash('sha256').update(token, 'utf8').digest()
/** Die Liste, nachdem `loss` darin steht; jeder andere Eintrag bleibt, wie er ist. */
const after = (devices: readonly StoredDevice[], loss: Loss): readonly StoredDevice[] =>
  devices.flatMap((device) => (device.id === loss.id ? loss.change(device) : [device]))
const removal = (id: string): Loss => ({
  ...{ id, reason: 'removal-unsaved' },
  change: () => [],
  factsOf: (device) => [{ kind: 'device-removed', ...device }]
})
const about = ({ id, hash }: Pick<StoredDevice, 'id' | 'hash'>) => ({ device: id, hash })

/** Was nicht mehr zu sagen ist, sobald ein neues Gerät gespeichert ist. */
const isSettledByPairing = ({ kind }: DeviceNotice): boolean => kind === 'unreadable' || kind === 'old-devices'

type Stand = ReturnType<GrantJournal['devices']>

/** Wie gut der Bestand bekannt ist: gelesen, kaputt und darum zu ersetzen, oder nicht zu lesen; dann bleibt er stehen. */
type Ground = 'read' | 'broken' | 'unread'

const OLD_DEVICES: DeviceNotice = { kind: 'old-devices' }

/** Was vom Bestand gilt; lässt sich eines von beiden nicht lesen, nichts. */
function compared(stored: Awaited<ReturnType<DeviceFile['read']>>, stand: Stand) {
  if (!('reason' in stored) && !('reason' in stand))
    return { ...coveredDevices(stored, stand), ground: 'read' as Ground }
  const notices: DeviceNotice[] = [
    ...('reason' in stored ? [{ kind: 'unreadable' } as const] : []),
    ...('reason' in stand ? [{ kind: 'journal-unreadable' } as const] : [])
  ]
  const isBroken = 'reason' in stored && stored.reason === 'broken' && !('reason' in stand)
  return { devices: [], notices, ground: isBroken ? ('broken' as const) : ('unread' as const) }
}

/** Muss der Nutzer erfahren, dass die Geräte von vor dem Umzug neu koppeln? Nach dem ersten im Profil nicht mehr. */
function pairsAgain(old: OldDevices | undefined, stand: Stand): boolean {
  if (old === 'earlier') return !('reason' in stand) && stand.size === 0
  return old === 'now' || typeof old === 'object'
}

export function createDevices({ file, journal, now, log, changes }: DeviceParts) {
  let devices: readonly StoredDevice[] = []
  let notices: readonly DeviceNotice[] = []
  let old: OldDevices | undefined
  /** Nur nach `read` steht in `devices` der ganze Bestand; sonst ist die Liste leer und gehört in keine Datei. */
  let ground: Ground = 'unread'
  /** Der Widerruf oder Entzug, der in der Datei noch fehlt. */
  let lag: Withdrawal | undefined
  /**
   * Alle Geräte sind entfernt, und in der Datei fehlt es noch: Dort gehört dann keines hinein, auch ungelesen. Mit
   * `unrecorded` fehlt es auch im Journal, weil unlesbar war, wen es kennt.
   */
  let cleared: 'recorded' | 'unrecorded' | undefined
  /** Was einem Gerät genommen wurde, das hier nicht bekannt war; der nächste Abgleich mit Journal trägt es ein. */
  const owed: Loss[] = []
  /** Was seit dem letzten gelungenen Schreiben genommen wurde und in der Datei noch fehlt. */
  const unwritten: Loss[] = []
  /**
   * Kennungen, deren Entzug in den Bestand kam, während das Journal nicht lesbar war, und ob das Gerät darin noch steht:
   * Nach einem Rechteentzug ja, und dann belegt der Eintrag hier kein Entfernen.
   */
  const amended = new Map<string, 'listed' | 'gone'>()
  /** Zählt jeden Widerruf und Entzug: Was vorher begann, gibt danach nichts mehr. */
  let withdrawals = 0
  let removedAll = 0
  const withdrawn = new Map<string, number>()
  /** Nannte die Datei beim letzten Abgleich Einträge, auch solche, die nicht gelten? */
  let hadEntries = false
  /** Jedes Gerät, das in diesem Lauf galt oder etwas verlor; seine Zeile steht im Journal. */
  const known = new Set<string>()
  let expiry: ReturnType<typeof setTimeout> | undefined
  const inOrder = createSerially()

  // Auch ohne Weckruf, etwa nach dem Ruhezustand: Ein einmal beobachteter
  // Ablauf ist ein Entzug. Eine zurückgestellte Uhr verlängert keine Kopplung.
  function expire(): boolean {
    const at = now()
    const ended = devices.filter(({ until }) => until <= at)
    if (!ended.length) return false
    for (const { id } of ended) unwritten.push(removal(id))
    const facts = ended.map((device) => ({ kind: 'device-removed' as const, ...about(device) }))
    withdraw(
      devices.filter(({ until }) => until > at),
      'removal-unsaved',
      facts
    )
    void settle()
    return true
  }
  function active() {
    expire()
    return devices
  }
  const find = (id: string) => active().find((device) => device.id === id)

  function apply(next: readonly StoredDevice[]): void {
    devices = next
    for (const { id } of next) known.add(id)
    if (expire()) return
    awaitExpiry()
    changes.emit()
  }

  /** Meldet auch den Ablauf einer Kopplung; spätestens nach `EXPIRY_CHECK_MS` rechnet er neu, falls der Rechner schlief. */
  function awaitExpiry(): void {
    clearTimeout(expiry)
    const next = Math.min(...devices.map(({ until }) => until))
    if (next === Infinity) return
    expiry = setTimeout(
      () => {
        if (!expire()) awaitExpiry()
      },
      Math.min(next - now(), EXPIRY_CHECK_MS)
    )
    expiry.unref()
  }

  /**
   * Der Stand im Journal. Es verliert nie eine Zeile: Fehlt ein bekanntes Gerät, sind seine Dateien gerade nicht da, etwa
   * weil der Ordner fort ist, und was dort steht, ist ebenso ungelesen.
   */
  function standNow(): Stand {
    const stand = journal.devices()
    const isWhole = 'reason' in stand || [...known].every((id) => stand.has(id))
    return isWhole ? stand : { reason: 'journal-unreadable' }
  }

  /** Schreibt `next`; ein Entzug, der währenddessen kam, fehlt danach noch in der Datei. */
  async function write(next: readonly StoredDevice[]): Promise<boolean> {
    const before = withdrawals
    const written = await file.write(next)
    if ('reason' in written) {
      log.error(OPERATION, withCode('write-failed', written))
      return false
    }
    if (before === withdrawals) {
      lag = cleared = undefined
      unwritten.length = 0
    }
    return true
  }

  /** Nach einem Entzug: die Datei nachziehen; ist der Bestand nicht bekannt, erst lesen. */
  async function settle(): Promise<{ ok: true } | { reason: 'write-failed' }> {
    await inOrder('file', async () => {
      if (ground === 'read' && cleared !== 'unrecorded' && owed.length === 0) await write(active())
      else await reconcile()
    })
    return unsaved() ? { reason: 'write-failed' } : ok
  }

  function withdraw(next: readonly StoredDevice[], reason: Withdrawal, facts: readonly GrantFact[]): void {
    withdrawals++
    // Ein entferntes Gerät bleibt genannt, auch wenn danach nur noch ein Recht wegfällt.
    lag = lag === 'removal-unsaved' ? lag : reason
    journal.take(...facts)
    apply(next)
  }

  /** Nimmt einem Gerät etwas. Kennt der Bestand es nicht, weil er ungelesen ist, vorgemerkt. */
  async function takeFrom(loss: Loss) {
    const { id, reason, factsOf } = loss
    const device = find(id)
    if (!device && ground === 'read') return { reason: 'not-found' } as const
    if (!device) owed.push(loss)
    unwritten.push(loss)
    withdraw(after(devices, loss), reason, device ? factsOf(about(device)) : [])
    const settled = await settle()
    return 'reason' in settled || known.has(id) || amended.has(id) ? settled : ({ reason: 'not-found' } as const)
  }

  const unsaved = (): Withdrawal | undefined =>
    journal.owes() || cleared === 'unrecorded' || owed.length > 0 ? lag : undefined

  /** Je Gerät, das gilt oder nach `stand` noch gekoppelt ist, sein Widerruf. */
  function removals(stand: Stand): GrantFact[] {
    const paired = new Map(devices.map((device) => [device.id, device.hash]))
    if (!('reason' in stand)) for (const [id, line] of stand) if (line.paired) paired.set(id, line.hash)
    return [...paired].map(([device, hash]) => ({ kind: 'device-removed', device, hash }))
  }

  /** Trägt „alle entfernt“ für jedes Gerät nach, das das Journal kennt, sobald es sich lesen lässt. */
  function recordCleared(): void {
    const stand = standNow()
    if (cleared !== 'unrecorded' || 'reason' in stand) return
    journal.take(...removals(stand))
    cleared = 'recorded'
  }

  /** Trägt ein, was vorgemerkt ist, sobald das Journal sagt, welches Gerät es war; ein ihm unbekanntes gilt ohnehin nicht. */
  function recordOwed(): void {
    const stand = owed.length > 0 ? standNow() : undefined
    if (!stand || 'reason' in stand) return
    const facts = owed.splice(0).flatMap(({ id, factsOf }) => {
      const line = stand.get(id)
      if (!line) return []
      known.add(id)
      return line.paired ? factsOf({ device: id, hash: line.hash }) : []
    })
    journal.take(...facts)
  }

  /**
   * Nur das Journal ist nicht lesbar: Der Entzug geht in den Bestand, wie er eben gelesen wurde. Fehlt darin eine der
   * Kennungen und nahm Minimap sie nicht selbst heraus, ist es nicht der, den der Nutzer vor sich hatte, und er bleibt stehen.
   */
  async function amend(stored: readonly StoredDevice[]): Promise<void> {
    const losses = [...unwritten]
    const isListed = ({ id }: Loss) => amended.get(id) === 'gone' || stored.some((device) => device.id === id)
    const next = losses.reduce(after, stored)
    if (!losses.every(isListed) || !(await write(next))) return
    for (const { id } of losses) amended.set(id, next.some((device) => device.id === id) ? 'listed' : 'gone')
  }

  /**
   * War der Bestand vorher nicht bekannt, geht der Entzug erst jetzt hinein: in das eben Gelesene. Kam währenddessen „Alle
   * Geräte entfernen“, bleibt davon nichts; zurückgeschrieben gälte jedes Gerät wieder.
   */
  async function carry(stored: Awaited<ReturnType<DeviceFile['read']>>): Promise<void> {
    if (ground === 'read' || cleared) await write(active())
    else if (!('reason' in stored)) await amend(stored)
  }

  async function reconcile(): Promise<void> {
    journal.take()
    const isKnown = ground === 'read' || cleared !== undefined
    if (lag && isKnown) await write(active())
    const stored = await file.read()
    // Erst nach dem Warten: Ein Widerruf währenddessen steht dann schon darin.
    recordCleared()
    recordOwed()
    const stand = standNow()
    const covered = compared(stored, stand)
    ground = covered.ground
    hadEntries = !('reason' in stored) && stored.length > 0
    // Was dieser Lauf selbst nahm, ist kein fremder Eintrag.
    const behind = lag !== undefined
    const isForeign = ({ kind }: DeviceNotice) => !behind || (kind !== 'removed' && kind !== 'right')
    notices = [...covered.notices.filter(isForeign), ...(pairsAgain(old, stand) ? [OLD_DEVICES] : [])]
    if (notices.length > 0) log.warn(OPERATION, { notices: notices.map(({ kind }) => kind) })
    apply(covered.devices)
    if (lag && !isKnown) await carry(stored)
  }

  /** Gibt ein Recht, wenn seit `since` niemand diesem Gerät etwas nahm. */
  async function grant(id: string, right: DeviceRight, since: number | undefined) {
    // Ein Abgleich von eben konnte nichts lesen: Kein Gerät gilt, also bekommt auch keines ein Recht.
    if (ground !== 'read') return { reason: 'not-saved' } as const
    const superseded = () => withdrawn.get(id) !== since || !find(id)
    const device = find(id)
    if (!device || superseded() || device[right]) return ok
    const fact = { ...about(device), right }
    if ('reason' in journal.give({ kind: 'device-right-granted', ...fact })) return { reason: 'not-recorded' } as const
    const given = () => active().map((one) => (one.id === id ? { ...one, [right]: true } : one))
    const saved = await write(given())
    // Ein Entzug von eben hat seine Zeile schon hinter dieser und schreibt die Datei gleich neu.
    if (superseded()) return ok
    if (saved) apply(given())
    else journal.take({ kind: 'device-right-withdrawn', ...fact })
    return saved ? ok : ({ reason: 'not-saved' } as const)
  }

  /** `since`: So oft hatte der Nutzer alle Geräte entfernt, als die Kopplung begann. */
  async function add(name: string, since: number): ReturnType<PairedDevices['pair']> {
    if (ground !== 'read') await reconcile()
    // Sind inzwischen alle entfernt, kommt es gar nicht erst in die Datei: Der Entzug gälte sonst als geschrieben.
    if (ground === 'unread' || since !== removedAll) return { reason: 'not-saved' }
    if (active().length >= MAX_DEVICES) return { reason: 'full' }
    const token = randomBytes(32).toString('hex')
    const pairedAt = now()
    const device: StoredDevice = {
      ...{ id: randomUUID(), name: name.slice(0, 60), hash: hashOf(token).toString('hex') },
      ...{ pairedAt, until: pairedAt + DEVICE_LIFETIME_MS, control: false, start: false }
    }
    const recorded = journal.give({ kind: 'device-paired', ...about(device) })
    if ('reason' in recorded) return { reason: 'not-saved' }
    const saved = await write([...active(), device])
    if (!saved || since !== removedAll) {
      journal.take({ kind: 'device-removed', ...about(device) })
      return { reason: 'not-saved' }
    }
    ground = 'read'
    old = undefined
    notices = notices.filter((notice) => !isSettledByPairing(notice))
    apply([...devices, device])
    return { token }
  }

  const server: PairedDevices = {
    recognize(token): PairedDevice | undefined {
      const hash = hashOf(token)
      // In fester Zeit: Die Dauer verrät nichts über den gespeicherten Hash.
      const found = active().find((device) => timingSafeEqual(Buffer.from(device.hash, 'hex'), hash))
      return found && { id: found.id, control: found.control, start: found.start }
    },
    any: () => active().length > 0,
    full: () => active().length >= MAX_DEVICES,
    pair(name) {
      const since = removedAll
      return inOrder('file', () => add(name, since))
    },
    onChange(listener) {
      const heard = changes.on(listener)
      return () => heard.dispose()
    }
  }

  return {
    ...server,

    /** Einmal beim Start: sichert den Bestand von vor dem Umzug und gleicht ab. */
    start: (): Promise<void> =>
      inOrder('file', async () => {
        old = await file.moveOld()
        if (typeof old === 'object') log.error(OPERATION, withCode('old-devices-not-moved', old))
        await reconcile()
      }),

    /** Der Abgleich des Bestands mit dem Journal, bei jedem Einschalten. */
    check: (): Promise<void> => inOrder('file', reconcile),

    /** Alle Geräte für das Fenster, älteste zuerst. */
    list: (): DeviceEntry[] =>
      active().map(({ id, name, until, control, start }) => ({ id, name, until, control, start })),

    /** Ist dieses Gerät sicher nicht mehr gekoppelt? Lässt sich der Bestand nicht lesen, nein. */
    isGone: (id: string): boolean => (ground === 'read' || !!cleared) && !active().some((device) => device.id === id),

    /**
     * Nennt der Bestand Geräte, auch solche, die nicht gelten? Lässt er oder das Journal sich nicht lesen, zählt das als Ja
     * (A28); so gilt ein Zertifikat ohne gemerkten Fingerabdruck nicht still als das erste (agenten-zugriff/63).
     */
    named: (): boolean => ground !== 'read' || hadEntries || devices.length > 0,

    /** Was im Bestand steht und nicht gilt, seit dem letzten Abgleich. */
    notices: (): readonly DeviceNotice[] => notices,

    /** Was gilt, aber weder im Journal noch in der Datei steht: Nach einem Neustart gälte wieder der alte Stand. */
    unsaved,

    /**
     * Schreibt den Entzug, der in Journal oder Datei noch fehlt; jedes andere Gerät bleibt im Bestand. Fehlt nichts, ist
     * die Antwort kein Versprechen: Beim Beenden wartete Minimap sonst jedes Mal darauf.
     */
    save(): Promise<void> | undefined {
      journal.take()
      return lag || owed.length > 0 ? settle().then(() => undefined) : undefined
    },

    /** Ändert die genannten Rechte; ein Entzug gilt mit dem Aufruf, eine Erteilung erst gespeichert. */
    async setRights(
      id: string,
      rights: Partial<DeviceRights>
    ): Promise<{ ok: true } | { reason: 'not-found' | 'not-recorded' | 'not-saved' | 'write-failed' }> {
      if (!find(id) && ground === 'read') return { reason: 'not-found' }
      const taken = DEVICE_RIGHTS.filter((right) => rights[right] === false)
      const given = DEVICE_RIGHTS.filter((right) => rights[right] === true)
      let settled: ReturnType<typeof takeFrom> | undefined
      if (taken.length > 0) {
        withdrawn.set(id, (withdrawn.get(id) ?? 0) + 1)
        const off = Object.fromEntries(taken.map((right) => [right, false]))
        settled = takeFrom({
          ...{ id, reason: 'right-unsaved' },
          change: (device) => [{ ...device, ...off }],
          factsOf: (device) => taken.map((right) => ({ kind: 'device-right-withdrawn', ...device, right }))
        })
      }
      const since = withdrawn.get(id)
      for (const right of given) {
        const granted = await inOrder('file', () => grant(id, right, since))
        if ('reason' in granted) return granted
      }
      return (await settled) ?? ok
    },

    /** Entfernt ein Gerät: Sein Token ergibt ab sofort keinen Aufrufer, seine Ströme enden. */
    revoke: (id: string): Promise<{ ok: true } | { reason: 'not-found' | 'write-failed' }> => takeFrom(removal(id)),

    /** Entfernt alle, auch ein Gerät, das nur noch das Journal kennt: Von Hand eingetragen gälte es sonst wieder. */
    async revokeAll(): Promise<{ ok: true } | { reason: 'write-failed' }> {
      removedAll++
      const stand = standNow()
      cleared = 'reason' in stand ? 'unrecorded' : 'recorded'
      notices = []
      owed.length = unwritten.length = 0
      withdraw([], 'removal-unsaved', removals(stand))
      return settle()
    }
  }
}

export type Devices = ReturnType<typeof createDevices>
