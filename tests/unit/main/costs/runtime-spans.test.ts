import { beforeEach, describe, expect, it } from 'vitest'
import { absolutePath } from '@src/shared/brands'
import { MAX_RUNTIME_SPANS, type StoredRuntimeSpan } from '@src/shared/costs/runtime-spans'
import { createRuntimeSpans } from '@src/main/costs'

const root = absolutePath('/projekt/privat')
const other = absolutePath('/anderes')
const DAY = 86_400_000
let time: number
let tick: number
let stored: StoredRuntimeSpan[]
const create = (retention?: (environment: typeof root) => number | 'all') =>
  createRuntimeSpans({
    appVersion: '1.2.3',
    now: () => time,
    clock: () => tick,
    load: () => stored,
    save: (rows) => {
      stored = structuredClone(rows)
    },
    ...(retention && { retention })
  })

beforeEach(() => {
  time = 1700000000000
  tick = 100
  stored = []
})

describe('lokale technische Laufzeitspannen', () => {
  it('misst monoton, speichert nur technische Felder und trennt Umgebungen', () => {
    const source = create()
    const data = source.start(root, {
      kind: 'operation',
      operation: 'demo.read',
      sessionId: 'privateFreitext',
      providerVersion: '/private/version'
    })
    expect(source.read(root)).toEqual([])
    time -= DAY
    tick += 16
    data.finish('access')
    data.finish('failed')
    source.start(other, { kind: 'session' }).finish()
    expect(source.read(root)).toEqual([
      expect.objectContaining({ appVersion: '1.2.3', durationMs: 16, operation: 'demo.read', failure: 'access' })
    ])
    expect(source.read(other)).toEqual([expect.objectContaining({ kind: 'session' })])
    source.dispose()
    expect(JSON.stringify(stored)).not.toContain('private')
    expect(JSON.stringify(stored)).not.toContain(root)
    const restarted = create()
    expect(restarted.read(root)).toEqual(source.read(root))
    restarted.dispose()
  })

  it('wendet die einstellbare Frist je Umgebung an und begrenzt den Bestand auch ohne Zeitgrenze', () => {
    const source = create((environment) => (environment === root ? 'all' : 30))
    source.start(other, { kind: 'session' }).finish()
    source.start(root, { kind: 'session' }).finish()
    time += 31 * DAY
    expect(source.read(other)).toHaveLength(0)
    expect(source.read(root)).toHaveLength(1)
    for (let i = 0; i < MAX_RUNTIME_SPANS; i++) source.start(root, { kind: 'adapter' }).finish()
    const rows = source.read(root)
    expect(rows).toHaveLength(MAX_RUNTIME_SPANS)
    expect(rows.every(({ kind }) => kind === 'adapter')).toBe(true)
    source.dispose()
  })
})
