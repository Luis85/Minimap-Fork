// Wann ein Pull Request auf den Nutzer wartet (remote-control/316).
import { describe, expect, it } from 'vitest'
import { pullNeedsYou, pullWaits } from '@src/shared/remote/pulls'

type Pull = Parameters<typeof pullWaits>[0]
const finished: Pull = { stage: 'in-review', ci: 'passed', conflict: false, blocked: false, draft: false }
const waits = (part: Partial<Pull>) => pullWaits({ ...finished, ...part })

describe('Braucht dich', () => {
  it.each<[string, Partial<Pull>, ReturnType<typeof pullWaits>]>([
    ['der Autopilot fragt', { handover: 'question' }, 'answer'],
    ['ein Chat wartet', { chat: 'waiting' }, 'answer'],
    ['ein Chat wartet, während der Autopilot arbeitet', { chat: 'waiting', handover: 'running' }, 'answer'],
    ['die CI ist rot', { ci: 'failed' }, 'ci'],
    ['er hat einen Konflikt', { conflict: true }, 'conflict'],
    ['er hat einen Konflikt, die CI läuft noch', { conflict: true, ci: 'pending' }, 'conflict'],
    ['er ist fertig', {}, 'merge'],
    ['er ist als Entwurf fertig', { draft: true }, 'review']
  ])('%s', (_name, part, reason) => {
    expect(waits(part)).toBe(reason)
    expect(pullNeedsYou({ ...finished, ...part })).toBe(true)
  })

  it('nennt den ersten Grund in fester Folge', () => {
    const all: Partial<Pull> = { chat: 'waiting', ci: 'failed', conflict: true }
    expect(waits(all)).toBe('answer')
    expect(pullWaits({ ...finished, ci: 'failed', conflict: true })).toBe('ci')
  })

  it.each<[string, Partial<Pull>]>([
    ['ein Chat daran arbeitet', { chat: 'running' }],
    ['der Autopilot daran arbeitet', { handover: 'running' }],
    ['er auf den Autopiloten wartet', { handover: 'queued' }]
  ])('wartet nicht auf dich, solange %s', (_name, busy) => {
    for (const part of [{}, { ci: 'failed' }, { conflict: true }] as const)
      expect(waits({ ...part, ...busy })).toBe(undefined)
  })

  it.each<[string, Partial<Pull>]>([
    ['eine andere Stufe', { stage: 'in-development' }],
    ['keine Stufe', { stage: null }],
    ['laufende CI', { ci: 'pending' }],
    ['eine Blockade', { blocked: true }]
  ])('gilt nicht als fertig durch %s', (_name, part) => {
    expect(waits(part)).toBe(undefined)
  })

  it('gilt ohne bekannte CI oder bei unbekanntem Konflikt nicht als fertig', () => {
    const { ci: _ci, ...noCi } = finished
    const { conflict: _conflict, ...unknown } = finished
    expect(pullWaits(noCi)).toBe(undefined)
    expect(pullWaits(unknown)).toBe(undefined)
    expect(pullWaits({ ...unknown, ci: 'failed' })).toBe('ci')
  })
})
