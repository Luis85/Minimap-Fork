/** Die Speichergrenze schwerer Befehle auf kleinen Linux-Rechnern (remote-control/329). */
import { describe, expect, it } from 'vitest'
import { limited, limitMb, memoryLimit, stuckAt } from '../../../scripts/lib/memory-limit.mjs'

describe('Speichergrenze', () => {
  it('lässt dem Rest des Rechners zwei Fünftel und vom freien Speicher 1 GB', () => {
    const GB = 1024 ** 3
    expect(limitMb(8 * GB, 7 * GB)).toBe(4915)
    expect(limitMb(8 * GB, 4 * GB)).toBe(3072)
    expect(limitMb(8 * GB, GB)).toBe(1024)
  })

  it('startet den Befehl unverändert in einem eigenen Scope, ohne Auslagern', () => {
    const { file, args } = limited('/usr/bin/node', ['a b.mjs', '--voll'], { unit: 'probe.scope', mb: 100 })
    expect(file).toBe('systemd-run')
    expect(args).toEqual(expect.arrayContaining(['--scope', '--unit=probe.scope', 'MemoryMax=100M', 'MemorySwapMax=0']))
    expect(args.slice(args.indexOf('--'))).toEqual(['--', '/usr/bin/node', 'a b.mjs', '--voll'])
  })

  it('gibt einen Befehl auf, der die Grenze 15 s lang fast ausfüllt, eine Spitze nicht', () => {
    const MB = 1024 ** 2
    const stuck = stuckAt(1000)
    const seconds = (count: number, mb: number) => Array.from({ length: count }, () => stuck(mb * MB)).at(-1)
    expect(seconds(14, 950)).toBe(false)
    expect(seconds(1, 500)).toBe(false)
    expect(seconds(14, 950)).toBe(false)
    expect(seconds(1, 950)).toBe(true)
  })

  it('gilt weder in der CI noch auf einem großen Rechner noch abgeschaltet', () => {
    expect(memoryLimit({ CI: 'true' })).toBeUndefined()
    expect(memoryLimit({ MINIMAP_KLEINER_RECHNER: '0' })).toBeUndefined()
    expect(memoryLimit({ MINIMAP_KLEINER_RECHNER: '1', MINIMAP_SPEICHERGRENZE: 'aus' })).toBeUndefined()
  })
})
