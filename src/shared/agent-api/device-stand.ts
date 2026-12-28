/**
 * Was nach dem Journal der Erteilungen für jedes Gerät gilt (agenten-zugriff/59, E169, E207, E208), und was davon der
 * Bestand trägt. Es zählt die Folge der Zeilen: Widerruf und Entzug gewinnen immer über eine ältere. Rein.
 */
import type { GrantNote } from './grant-journal'
import { DEVICE_LIFETIME_MS, DEVICE_RIGHTS, type DeviceNotice, type DeviceRights } from './devices'

/** Der letzte Stand eines Geräts im Journal; ein entferntes bleibt mit `paired: false` darin. */
interface DeviceLine extends DeviceRights {
  readonly hash: string
  /** Die Zeit der Kopplung aus dem Journal, nicht aus dem Bestand. */
  readonly pairedAt: number
  readonly paired: boolean
}
/** Je Kennung der letzte Stand; ohne Eintrag wurde das Gerät nie gekoppelt. */
export type DeviceStand = ReadonlyMap<string, DeviceLine>

const NO_RIGHTS = { control: false, start: false } as const

/** Der Stand nach allen Zeilen, in ihrer Reihenfolge. */
export function deviceStandOf(entries: readonly GrantNote[]): DeviceStand {
  const stand = new Map<string, DeviceLine>()
  for (const entry of entries) {
    if (!('device' in entry)) continue
    const { device, hash } = entry
    if (entry.kind === 'device-paired') {
      stand.set(device, { hash, pairedAt: entry.at, paired: true, ...NO_RIGHTS })
      continue
    }
    const known = stand.get(device)
    if (!known) continue
    if (entry.kind === 'device-removed') stand.set(device, { ...known, paired: false, ...NO_RIGHTS })
    else if (entry.kind === 'device-right-withdrawn') stand.set(device, { ...known, [entry.right]: false })
    // Eine Erteilung gilt nur dem Token, das gekoppelt wurde.
    else if (known.paired && known.hash === hash) stand.set(device, { ...known, [entry.right]: true })
  }
  return stand
}

/** Was der Abgleich von einem Eintrag des Bestands braucht. */
interface DeviceClaim extends DeviceRights {
  readonly id: string
  readonly hash: string
  readonly pairedAt: number
  readonly until: number
}

/** Der Bestand, soweit das Journal ihn deckt, und was darin nicht gilt. Eine zweite Zeile derselben Kennung zählt nicht. */
export function coveredDevices<Device extends DeviceClaim>(stored: readonly Device[], stand: DeviceStand) {
  const devices = new Map<string, Device>()
  const notices: DeviceNotice[] = []
  for (const claim of stored) {
    const { id: device } = claim
    const line = stand.get(device)
    if (!line || line.hash !== claim.hash) notices.push({ kind: 'unpaired', device })
    else if (!line.paired) notices.push({ kind: 'removed', device })
    else if (!devices.has(device)) {
      if (DEVICE_RIGHTS.some((right) => claim[right] && !line[right])) notices.push({ kind: 'right', device })
      devices.set(device, {
        ...claim,
        control: claim.control && line.control,
        start: claim.start && line.start,
        pairedAt: line.pairedAt,
        until: Math.min(claim.until, line.pairedAt + DEVICE_LIFETIME_MS)
      })
    }
  }
  return { devices: [...devices.values()], notices }
}
