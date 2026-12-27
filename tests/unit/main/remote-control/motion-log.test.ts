/** Messwerte des Handys im Protokoll (remote-control/219). */
import { expect, it, vi } from 'vitest'
import { motionLog } from '@src/main/remote-control/motion-log'

it('schreibt die Zahlen mit ihren Namen und hört nach 200 Abläufen auf', () => {
  const info = vi.fn()
  const measured = motionLog({ info })
  const motion = { cause: 'opens', installed: true, still: false, width: 390, screen: 844, frames: [], reports: [] }
  const taken = Array.from({ length: 201 }, () => measured({ ...motion, cause: 'opens' }))
  expect(taken.filter(Boolean)).toHaveLength(200)
  expect(info).toHaveBeenCalledTimes(200)
  expect(info.mock.calls[0]).toEqual([
    'remote-control.motion',
    expect.objectContaining({ cause: 'opens', fields: expect.arrayContaining(['pageTop', 'headTop']) })
  ])
})
