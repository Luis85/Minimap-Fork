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
 * - **Abgleich** (`check`): beim Start und bei jedem Einschalten gilt vom Bestand nur, was das Journal deckt
 *   (`src/shared/agent-api/device-stand.ts`). Lässt sich eines von beiden nicht lesen, gilt kein Gerät.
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
import type { Logger } from '../ports/logger'
import type { PairedDevice, PairedDevices } from '../ports/remote-control'
import type { GrantJournal } from './grant-journal'

/** So viele Geräte sind höchstens zugleich gekoppelt. */
const MAX_DEVICES = 16

const OPERATION = 'agent-api.devices'

/** Ein Gerät, wie das Fenster es zeigt: ohne Hash. */
type DeviceEntry = Omit<StoredDevice, 'hash' | 'pairedAt'>

/** Was gilt, aber den nächsten Start nicht überlebte. */
type Withdrawal = 'removal-unsaved' | 'right-unsaved'

interface DeviceParts {
  file: DeviceFile
  /** Das Journal der Erteilungen; an ihm hängt, was gilt. */
  journal: Pick<GrantJournal, 'give' | 'take' | 'owes' | 'devices'>
  now: () => number
  log: Pick<Logger, 'warn' | 'error'>
}

const ok = { ok: true } as const
const hashOf = (token: string): Buffer => createHash('sha256').update(token, 'utf8').digest()
const without = (devices: readonly StoredDevice[], id: string) => devices.filter((device) => device.id !== id)
const about = ({ id, hash }: Pick<StoredDevice, 'id' | 'hash'>) => ({ device: id, hash })

/** Was nicht mehr zu sagen ist, sobald ein neues Gerät gespeichert ist. */
const isSettledByPairing = ({ kind }: DeviceNotice): boolean => kind === 'unreadable' || kind === 'old-devices'

type Stand = ReturnType<GrantJournal['devices']>

const OLD_DEVICES: DeviceNotice = { kind: 'old-devices' }

/** Was vom Bestand gilt; lässt sich eines von beiden nicht lesen, nichts. */
function compared(stored: Awaited<ReturnType<DeviceFile['read']>>, stand: Stand) {
  if (!('reason' in stored) && !('reason' in stand)) return { ...coveredDevices(stored, stand), readable: true }
  const notices: DeviceNotice[] = [
    ...('reason' in stored ? [{ kind: 'unreadable' } as const] : []),
    ...('reason' in stand ? [{ kind: 'journal-unreadable' } as const] : [])
  ]
  return { devices: [], notices, readable: false }
}

/** Muss der Nutzer erfahren, dass die Geräte von vor dem Umzug neu koppeln? Nach dem ersten im Profil nicht mehr. */
function pairsAgain(old: OldDevices | undefined, stand: Stand): boolean {
  if (old === 'earlier') return !('reason' in stand) && stand.size === 0
  return old === 'now' || old === 'failed'
}

export function createDevices({ file, journal, now, log }: DeviceParts) {
  let devices: readonly StoredDevice[] = []
  let notices: readonly DeviceNotice[] = []
  let old: OldDevices | undefined
  /** Bestand und Journal ließen sich zuletzt lesen; vorher koppelt niemand über einen ungelesenen Bestand hinweg. */
  let ready = false
  /** Der Widerruf oder Entzug, der in der Datei noch fehlt. */
  let lag: Withdrawal | undefined
  /** Zählt jeden Widerruf und Entzug: Was vorher begann, gibt danach nichts mehr. */
  let withdrawals = 0
  let removedAll = 0
  const withdrawn = new Map<string, number>()
  const listeners = new Set<() => void>()
  const inOrder = createSerially()

  const active = () => devices.filter(({ until }) => now() < until)
  const find = (id: string) => active().find((device) => device.id === id)

  function apply(next: readonly StoredDevice[]): void {
    devices = next
    for (const listener of [...listeners]) listener()
  }

  /** Schreibt `next`; ein Entzug, der währenddessen kam, fehlt danach noch in der Datei. */
  async function write(next: readonly StoredDevice[]): Promise<boolean> {
    const before = withdrawals
    if ('reason' in (await file.write(next))) {
      log.error(OPERATION, 'write-failed')
      return false
    }
    if (before === withdrawals) lag = undefined
    return true
  }

  /** Nach einem Entzug: die Datei nachziehen. */
  async function settle(): Promise<{ ok: true } | { reason: 'write-failed' }> {
    await inOrder('file', () => write(active()))
    return unsaved() ? { reason: 'write-failed' } : ok
  }

  function withdraw(next: readonly StoredDevice[], reason: Withdrawal, facts: readonly GrantFact[]): void {
    withdrawals++
    // Ein entferntes Gerät bleibt genannt, auch wenn danach nur noch ein Recht wegfällt.
    lag = lag === 'removal-unsaved' ? lag : reason
    journal.take(...facts)
    apply(next)
  }

  const unsaved = (): Withdrawal | undefined => (lag && journal.owes() ? lag : undefined)

  async function reconcile(): Promise<void> {
    // Was dieser Lauf selbst nahm, ist kein fremder Eintrag.
    const behind = lag !== undefined && !(await write(active()))
    const stored = await file.read()
    // Erst nach dem Warten: Ein Widerruf währenddessen steht dann schon darin.
    const stand = journal.devices()
    const covered = compared(stored, stand)
    ready = covered.readable
    const isForeign = ({ kind }: DeviceNotice) => !behind || (kind !== 'removed' && kind !== 'right')
    notices = [...covered.notices.filter(isForeign), ...(pairsAgain(old, stand) ? [OLD_DEVICES] : [])]
    if (notices.length > 0) log.warn(OPERATION, { notices: notices.map(({ kind }) => kind) })
    apply(covered.devices)
  }

  /** Gibt ein Recht, wenn seit `since` niemand diesem Gerät etwas nahm. */
  async function grant(id: string, right: DeviceRight, since: number | undefined) {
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
    if (!ready) await reconcile()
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
    ready = true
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
      listeners.add(listener)
      return () => void listeners.delete(listener)
    }
  }

  return {
    ...server,

    /** Einmal beim Start: sichert den Bestand von vor dem Umzug und gleicht ab. */
    start: (): Promise<void> =>
      inOrder('file', async () => {
        old = await file.moveOld()
        if (old === 'failed') log.error(OPERATION, 'old-devices-not-moved')
        await reconcile()
      }),

    /** Der Abgleich des Bestands mit dem Journal, bei jedem Einschalten. */
    check: (): Promise<void> => inOrder('file', reconcile),

    /** Alle Geräte für das Fenster, älteste zuerst. */
    list: (): DeviceEntry[] =>
      active().map(({ id, name, until, control, start }) => ({ id, name, until, control, start })),

    /** Was im Bestand steht und nicht gilt, seit dem letzten Abgleich. */
    notices: (): readonly DeviceNotice[] => notices,

    /** Was gilt, aber weder im Journal noch in der Datei steht: Nach einem Neustart gälte wieder der alte Stand. */
    unsaved,

    /** Schreibt, was in Journal und Datei noch fehlt, und ändert sonst nichts. */
    async save(): Promise<void> {
      journal.take()
      if (lag) await settle()
    },

    /** Ändert die genannten Rechte; ein Entzug gilt mit dem Aufruf, eine Erteilung erst gespeichert. */
    async setRights(
      id: string,
      rights: Partial<DeviceRights>
    ): Promise<{ ok: true } | { reason: 'not-found' | 'not-recorded' | 'not-saved' | 'write-failed' }> {
      const device = find(id)
      if (!device) return { reason: 'not-found' }
      const taken = DEVICE_RIGHTS.filter((right) => rights[right] === false)
      const given = DEVICE_RIGHTS.filter((right) => rights[right] === true)
      let settled: Promise<{ ok: true } | { reason: 'write-failed' }> | undefined
      if (taken.length > 0) {
        withdrawn.set(id, (withdrawn.get(id) ?? 0) + 1)
        const off = Object.fromEntries(taken.map((right) => [right, false]))
        withdraw(
          devices.map((one) => (one.id === id ? { ...one, ...off } : one)),
          'right-unsaved',
          taken.map((right) => ({ kind: 'device-right-withdrawn', ...about(device), right }))
        )
        settled = settle()
      }
      const since = withdrawn.get(id)
      for (const right of given) {
        const granted = await inOrder('file', () => grant(id, right, since))
        if ('reason' in granted) return granted
      }
      return (await settled) ?? ok
    },

    /** Entfernt ein Gerät: Sein Token ergibt ab sofort keinen Aufrufer, seine Ströme enden. */
    async revoke(id: string): Promise<{ ok: true } | { reason: 'not-found' | 'write-failed' }> {
      const device = find(id)
      if (!device) return { reason: 'not-found' }
      withdraw(without(devices, id), 'removal-unsaved', [{ kind: 'device-removed', ...about(device) }])
      return settle()
    },

    /** Entfernt alle, auch ein Gerät, das nur noch das Journal kennt: Von Hand eingetragen gälte es sonst wieder. */
    async revokeAll(): Promise<{ ok: true } | { reason: 'write-failed' }> {
      removedAll++
      const stand = journal.devices()
      const known = new Map(devices.map((device) => [device.id, device.hash]))
      if (!('reason' in stand)) for (const [id, { paired, hash }] of stand) if (paired) known.set(id, hash)
      notices = []
      withdraw(
        [],
        'removal-unsaved',
        [...known].map(([device, hash]) => ({ kind: 'device-removed', device, hash }))
      )
      return settle()
    }
  }
}

export type Devices = ReturnType<typeof createDevices>
