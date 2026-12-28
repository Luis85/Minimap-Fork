/** Die Speichergrenze schwerer Befehle auf kleinen Linux-Rechnern (remote-control/329). */
import { describe, expect, it } from 'vitest'
import { goEnv, limited, limitMb, memoryLimit } from '../../../scripts/lib/memory-limit.mjs'

describe('Speichergrenze', () => {
  it('lässt dem Rest des Rechners zwei Fünftel', () => {
    expect(limitMb(8 * 1024 ** 3)).toBe(4915)
  })

  it('startet den Befehl unverändert in einem eigenen Scope, ohne Auslagern', () => {
    const { file, args } = limited('/usr/bin/node', ['a b.mjs', '--voll'], { unit: 'probe.scope', mb: 100 })
    expect(file).toBe('systemd-run')
    expect(args).toEqual(expect.arrayContaining(['--scope', '--unit=probe.scope', 'MemoryMax=100M', 'MemorySwapMax=0']))
    expect(args.slice(args.indexOf('--'))).toEqual(['--', '/usr/bin/node', 'a b.mjs', '--voll'])
  })

  it('nennt Programmen in Go eine Grenze darunter; was gesetzt ist, geht vor', () => {
    expect(goEnv(4000, { PATH: '/bin' })).toEqual({ GOMEMLIMIT: '3000MiB', GOMAXPROCS: '2', PATH: '/bin' })
    expect(goEnv(4000, { GOMEMLIMIT: 'off' })).toMatchObject({ GOMEMLIMIT: 'off' })
  })

  it('gilt weder in der CI noch auf einem großen Rechner noch abgeschaltet', () => {
    expect(memoryLimit({ CI: 'true' })).toBeUndefined()
    expect(memoryLimit({ MINIMAP_KLEINER_RECHNER: '0' })).toBeUndefined()
    expect(memoryLimit({ MINIMAP_KLEINER_RECHNER: '1', MINIMAP_SPEICHERGRENZE: 'aus' })).toBeUndefined()
  })
})
