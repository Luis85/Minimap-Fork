import * as v from 'valibot'
import { describe, expect, it } from 'vitest'
import { defaultQuietHours, inQuietHours } from '@src/shared/agent-inbox/quiet-hours'
import { initialMemory, inboxMemory } from '@src/shared/agent-inbox/view-memory'

const at = (time: string) => new Date(`2026-12-24T${time}:00`).getTime()
const quiet = (from: string, to: string) => ({ enabled: true, from, to })

describe('Ruhezeit der Hinweise', () => {
  it.each([
    ['über Mitternacht, abends', '22:00', '07:00', '22:00', true],
    ['über Mitternacht, nachts', '22:00', '07:00', '03:30', true],
    ['über Mitternacht, am Ende', '22:00', '07:00', '07:00', false],
    ['über Mitternacht, mittags', '22:00', '07:00', '12:00', false],
    ['am selben Tag, darin', '12:00', '13:00', '12:59', true],
    ['am selben Tag, davor', '12:00', '13:00', '11:59', false],
    ['gleiche Zeiten', '08:00', '08:00', '08:00', false]
  ])('%s', (_name, from, to, now, expected) => {
    expect(inQuietHours(quiet(from, to), at(now))).toBe(expected)
  })
  it('ist zuerst aus', () => {
    expect(inQuietHours(defaultQuietHours, at('23:00'))).toBe(false)
    expect(inQuietHours(undefined, at('23:00'))).toBe(false)
  })
  it('liest ein altes Gedächtnis ohne Ruhezeit und ersetzt eine unlesbare', () => {
    const memory = { ...initialMemory(), notices: { enabled: true, kinds: ['question'] } }
    expect(v.parse(inboxMemory, memory).notices).toEqual(memory.notices)
    const broken = { ...memory, notices: { ...memory.notices, quiet: { enabled: true, from: '25:00', to: 'x' } } }
    expect(v.parse(inboxMemory, broken).notices).toEqual({ ...memory.notices, quiet: defaultQuietHours })
  })
})
