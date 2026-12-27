/** Die offenen Rücknahmen (workflow-board/75): Frist, einmaliges Gelten und dass nichts liegen bleibt. */
import { expect, it } from 'vitest'
import { createTakeBacks } from '@src/main/workflow/take-backs'
import { takeBackClock } from '@tests/fakes/quick-acceptance'

type Kept = NonNullable<Parameters<typeof createTakeBacks<string>>[2]>

function setup() {
  const clock = takeBackClock()
  const kept: Kept = new Map()
  return { clock, kept, takeBacks: createTakeBacks<string>(clock, 15_000, kept) }
}

it('gibt jedes Token genau einmal her, auch wenn zwei zugleich fragen', () => {
  const { takeBacks, kept, clock } = setup()
  const { token } = takeBacks.put('davor')
  const answers = [takeBacks.take(token), takeBacks.take(token)]
  expect(answers.map((answer) => answer?.item)).toEqual(['davor', undefined])
  expect(kept.size).toBe(0)
  expect(clock.pending()).toBe(0)
})

it('zählt die Frist je Token ab dem Ablegen; Abgelaufenes liegt danach nicht mehr da', () => {
  const { takeBacks, kept, clock } = setup()
  const first = takeBacks.put('eins')
  clock.advance(10_000)
  const second = takeBacks.put('zwei')
  expect(second.expiresAt - first.expiresAt).toBe(10_000)
  clock.advance(5_000)
  expect([...kept.keys()]).toEqual([second.token])
  expect(takeBacks.take(first.token)).toBeUndefined()
  const taken = takeBacks.take(second.token)
  expect(taken?.valid()).toBe(true)
  clock.advance(10_000)
  expect(taken?.valid()).toBe(false)
})

it('kommt der Ablauf zu spät, etwa nach dem Ruhezustand, gilt trotzdem die Uhr', () => {
  const clock = takeBackClock()
  const takeBacks = createTakeBacks<string>({ now: clock.now, after: () => ({ dispose: () => {} }) }, 15_000)
  const { token } = takeBacks.put('davor')
  clock.advance(15_000)
  expect(takeBacks.take(token)).toBeUndefined()
})

it('nachsehen verbraucht nichts und nennt nichts, was es nicht gibt', () => {
  const { takeBacks } = setup()
  const { token } = takeBacks.put('davor')
  expect(takeBacks.peek(token)).toBe('davor')
  expect(takeBacks.peek('unbekannt')).toBeUndefined()
  expect(takeBacks.take(token)?.item).toBe('davor')
  expect(takeBacks.peek(token)).toBeUndefined()
})

it('nach dem Ende ist nichts mehr da, und nichts kommt dazu', () => {
  const { takeBacks, kept, clock } = setup()
  const before = takeBacks.put('davor')
  takeBacks.dispose()
  const after = takeBacks.put('zu spät')
  expect(kept.size).toBe(0)
  expect(clock.pending()).toBe(0)
  for (const { token } of [before, after]) expect(takeBacks.take(token)).toBeUndefined()
})
