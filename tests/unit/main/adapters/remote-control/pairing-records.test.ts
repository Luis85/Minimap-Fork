// Was über Kopplungen im Protokoll steht (agenten-zugriff/58): Fehlversuche und Enden der Einladung. Den Bestand der Geräte
// prüft tests/unit/main/agent-api/paired-devices*.test.ts.
import { afterEach, describe, expect, it, vi } from 'vitest'
import { pairing } from '@src/main/adapters/remote-control/pairing'
import { deviceStock } from '@tests/support/device-stock'

const sender = '192.168.1.7'
const MINUTES = 60_000
const wrongFor = (code: string) => (code === '000000' ? '000001' : '000000')
const newLog = () => ({ info: vi.fn(), warn: vi.fn(), error: vi.fn() })
/** Die Zeilen zur Kopplung in ihrer Reihenfolge, ohne den Namen des Vorgangs. */
function linesOf({ info, warn }: ReturnType<typeof newLog>) {
  const calls = [info, warn].flatMap(({ mock }) =>
    mock.calls.map(([, details], index) => ({ details, order: mock.invocationCallOrder[index]! }))
  )
  return calls.sort((a, b) => a.order - b.order).map(({ details }) => details)
}
const ended = (cause: string, from?: string) => ({
  reason: 'invitation-ended',
  cause,
  ...(from !== undefined && { sender: from })
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('Fehlversuche bei offener Einladung', () => {
  it('stehen alle im Protokoll, auch ohne Code und nach einer gedrosselten Zeile desselben Absenders', async () => {
    const log = newLog()
    const devices = pairing(deviceStock().devices, 'profil', log)
    await devices.exchange(devices.invitation(), '', sender)
    for (let i = 0; i < 3; i++) await devices.exchange('123456', '', sender)
    devices.invite()
    for (let i = 0; i < 5; i++) expect(await devices.exchange('', '', sender)).toBeUndefined()
    expect(linesOf(log)).toEqual([
      ended('paired', sender),
      { reason: 'no-invitation', sender },
      ...Array.from({ length: 5 }, () => ({ reason: 'no-code', sender }))
    ])
  })

  it('stehen auch bei 16 gekoppelten Geräten alle da, und die Einladung bleibt offen', async () => {
    const log = newLog()
    const devices = pairing(deviceStock().devices, 'profil', log)
    for (let i = 0; i < 16; i++) {
      devices.invite()
      await devices.exchange(devices.invitation())
    }
    devices.invite()
    const code = devices.invitation()
    log.warn.mockClear()
    for (let i = 0; i < 3; i++) expect(await devices.exchange(code, '', sender)).toBeUndefined()
    expect(log.warn.mock.calls.map(([, details]) => details)).toEqual(
      Array.from({ length: 3 }, () => ({ reason: 'full', sender }))
    )
    expect(devices.invitation()).toBe(code)
  })
})

describe('Ende der Einladung im Protokoll', () => {
  it('nennt Ersetzen, Entfernen und Ausschalten je einmal, ohne Absender und ohne Code', async () => {
    const log = newLog()
    const devices = pairing(deviceStock().devices, 'profil', log)
    const codes = [devices.invitation()]
    devices.invite()
    codes.push(devices.invitation())
    devices.close('forgotten')
    devices.close('forgotten')
    devices.invite()
    codes.push(devices.invitation())
    devices.close()
    devices.close()
    expect(devices.invitation()).toBe('')
    expect(linesOf(log)).toEqual([ended('replaced'), ended('forgotten'), ended('stopped')])
    for (const code of codes) expect(JSON.stringify(linesOf(log))).not.toContain(code)
  })

  it('nennt den Ablauf nach 30 Minuten auch dann, wenn danach niemand anfragt', async () => {
    vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'] })
    const log = newLog()
    const devices = pairing(deviceStock().devices, 'profil', log)
    vi.advanceTimersByTime(30 * MINUTES - 1)
    expect(linesOf(log)).toEqual([])
    vi.advanceTimersByTime(1)
    expect(linesOf(log)).toEqual([ended('expired')])
    await devices.exchange('123456', '', sender)
    devices.invite()
    devices.close('forgotten')
    expect(linesOf(log)).toEqual([ended('expired'), { reason: 'no-invitation', sender }, ended('forgotten')])
  })

  it('nennt den Ablauf vor dem nächsten Versuch, wenn der Rechner währenddessen schlief', async () => {
    // Nur die Uhr geht weiter; der Timer kam noch nicht dran.
    vi.useFakeTimers({ toFake: ['Date'] })
    const log = newLog()
    const devices = pairing(deviceStock().devices, 'profil', log)
    const code = devices.invitation()
    vi.advanceTimersByTime(30 * MINUTES)
    expect(await devices.exchange(code, '', sender)).toBeUndefined()
    devices.invite()
    expect(linesOf(log)).toEqual([ended('expired'), { reason: 'no-invitation', sender }])
  })

  it('beendet eine Einladung nicht zweimal: Nach falschen Codes oder Kopplung läuft nichts mehr ab', async () => {
    vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'] })
    const log = newLog()
    const devices = pairing(deviceStock().devices, 'profil', log)
    for (let i = 0; i < 5; i++) await devices.exchange(wrongFor(devices.invitation()), '', sender)
    devices.invite()
    await devices.exchange(devices.invitation(), '', sender)
    vi.advanceTimersByTime(60 * MINUTES)
    devices.invite()
    devices.close()
    expect(linesOf(log).filter(({ reason }) => reason === 'invitation-ended')).toEqual([
      ended('wrong-codes', sender),
      ended('paired', sender),
      ended('stopped')
    ])
  })

  it('hält mit dem Ablauf weder die App noch einen Test offen', async () => {
    const timers = vi.spyOn(globalThis, 'setTimeout')
    pairing(deviceStock().devices, 'profil')
    const limits = timers.mock.results.filter((_, index) => timers.mock.calls[index]![1] === 30 * MINUTES)
    expect(limits.map(({ value }) => value.hasRef())).toEqual([false])
  })
})

describe('Kopplung und Protokoll', () => {
  it('meldet eine Kopplung erst, wenn sie gespeichert ist, und koppelt mit einem Code nur ein Gerät', async () => {
    const log = newLog()
    const { devices } = deviceStock()
    const door = pairing(devices, 'profil', log)
    const code = door.invitation()
    const stored: number[] = []
    log.info.mockImplementation(() => stored.push(devices.list().length))
    const tokens = await Promise.all([door.exchange(code, '', sender), door.exchange(code, '', '192.168.1.8')])
    expect(tokens.map(Boolean)).toEqual([true, false])
    expect(devices.list()).toHaveLength(1)
    expect(stored).toEqual([1])
    expect(log.info.mock.calls.map(([, details]) => details)).toEqual([ended('paired', sender)])
  })

  it('nennt ein eigenes Ende, wenn sich das Gerät nicht speichern lässt', async () => {
    const log = newLog()
    const { devices, breakDisk } = deviceStock()
    const door = pairing(devices, 'profil', log)
    const code = door.invitation()
    breakDisk()
    expect(await door.exchange(code, '', sender)).toEqual({ reason: 'not-saved' })
    breakDisk(false)
    expect(linesOf(log)).toEqual([ended('not-saved', sender)])
    // Der Code bleibt verbraucht.
    expect(await door.exchange(code, '', sender)).toBeUndefined()
    expect(devices.list()).toEqual([])
  })
})
