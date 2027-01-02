// Was in der längsten Pause des Hauptprozesses lief (tests/e2e/support/main-pauses.mjs, remote-control/542).
import { setTimeout as wait } from 'node:timers/promises'
import { describe, expect, it } from 'vitest'
import { describePause, startPauses, stopPauses } from '../../e2e/support/main-pauses.mjs'

function reckonsItself(ms: number): number {
  const end = process.hrtime.bigint() + BigInt(ms) * 1_000_000n
  let sum = 0
  // Selten auf die Uhr sehen: Sonst steht im Profil die Uhr statt dieser Funktion.
  while (process.hrtime.bigint() < end) for (let i = 0; i < 100_000; i++) sum += Math.sqrt(sum + i)
  return sum
}
const standsStill = (ms: number) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms)

async function measured(halt: (ms: number) => unknown) {
  await startPauses()
  await wait(50)
  halt(300)
  await wait(50)
  const { mainMaxDelayMs, ...rest } = await stopPauses()
  return { mainMaxDelayMs, ...describePause(rest) }
}

describe('Längste Pause des Hauptprozesses', () => {
  it('nennt eigene Arbeit mit ihrer Rechenzeit und der Funktion', async () => {
    const pause = await measured(reckonsItself)
    expect(pause.wallMs).toBeGreaterThanOrEqual(295)
    expect(pause.mainMaxDelayMs).toBeGreaterThanOrEqual(280)
    // Auf einem vollen Rechner bekommt der Thread weniger als die ganze Zeit.
    expect(pause.cpuMs).toBeGreaterThan(100)
    expect(pause.ran[0]).toMatch(/^reckonsItself .*e2e-main-pauses\.test\.ts:\d+ \d+ ms$/)
    expect(pause.text).toContain(`davon rechnete der Hauptthread ${pause.cpuMs} ms`)
  })

  it('zeigt am angehaltenen Thread eine lange Pause fast ohne Rechenzeit', async () => {
    const pause = await measured(standsStill)
    expect(pause.wallMs).toBeGreaterThanOrEqual(295)
    expect(pause.cpuMs).toBeLessThan(50)
  })

  it('zählt nur, was in der Pause lief, und sagt es, wenn nichts erfasst ist', () => {
    const frame = (functionName: string) => ({ functionName, scriptId: '1', url: '', lineNumber: 0, columnNumber: 0 })
    const profile = {
      startTime: 0,
      nodes: [
        { id: 1, callFrame: frame('vorher') },
        { id: 2, callFrame: frame('darin') }
      ],
      samples: [1, 2, 2],
      timeDeltas: [0, 10_000, 10_000]
    }
    expect(describePause({ longest: { from: 10_000, to: 20_000, cpu: 9_000 }, profile }).ran).toEqual(['darin 10 ms'])
    expect(describePause({ longest: { from: 90_000, to: 95_000, cpu: 0 }, profile }).text).toContain('nichts Erfasstes')
  })

  it('nennt bei fehlenden Stichproben auch, worin der Thread danach stand', () => {
    const node = (id: number, functionName: string) => ({ id, callFrame: { functionName, url: '', lineNumber: 0 } })
    const profile = {
      startTime: 0,
      nodes: [node(1, 'from'), node(2, 'fsync')],
      samples: [1, 2, 2],
      timeDeltas: [0, 180_000, 2_000]
    }
    expect(describePause({ longest: { from: 0, to: 182_000, cpu: 1_000 }, profile }).ran).toEqual([
      'from bis fsync 180 ms',
      'fsync 2 ms'
    ])
  })
})
