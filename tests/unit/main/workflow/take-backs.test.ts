/** Die offenen Rücknahmen (workflow-board/75): Frist, einmaliges Gelten, Besitz und dass nichts liegen bleibt. */
import { expect, it } from 'vitest'
import { createTakeBacks, takeBackHolder } from '@src/main/workflow/take-backs'
import type { AgentId, ClientId } from '@src/shared/agent-api/caller'
import { absolutePath } from '@src/shared/brands'
import { takeBackClock } from '@tests/fakes/quick-acceptance'

type Kept = NonNullable<Parameters<typeof createTakeBacks<string>>[2]>

function setup() {
  const clock = takeBackClock()
  const kept: Kept = new Map()
  return { clock, kept, takeBacks: createTakeBacks<string>(clock, 15_000, kept) }
}

it('gibt jedes Token genau einmal her, auch wenn zwei zugleich fragen', () => {
  const { takeBacks, kept, clock } = setup()
  const { token } = takeBacks.put('davor', 'a')
  const answers = [takeBacks.take(token, 'a'), takeBacks.take(token, 'a')]
  expect(answers.map((answer) => answer?.item)).toEqual(['davor', undefined])
  expect(kept.size).toBe(0)
  expect(clock.pending()).toBe(0)
})

it('zählt die Frist je Token ab dem Ablegen; Abgelaufenes liegt danach nicht mehr da', () => {
  const { takeBacks, kept, clock } = setup()
  const first = takeBacks.put('eins', 'a')
  clock.advance(10_000)
  const second = takeBacks.put('zwei', 'a')
  expect(second.expiresAt - first.expiresAt).toBe(10_000)
  clock.advance(5_000)
  expect([...kept.keys()]).toEqual([second.token])
  expect(takeBacks.take(first.token, 'a')).toBeUndefined()
  const taken = takeBacks.take(second.token, 'a')
  expect(taken?.valid()).toBe(true)
  clock.advance(10_000)
  expect(taken?.valid()).toBe(false)
})

it('kommt der Ablauf zu spät, etwa nach dem Ruhezustand, gilt trotzdem die Uhr', () => {
  const clock = takeBackClock()
  const takeBacks = createTakeBacks<string>({ now: clock.now, after: () => ({ dispose: () => {} }) }, 15_000)
  const { token } = takeBacks.put('davor', 'a')
  clock.advance(15_000)
  expect(takeBacks.take(token, 'a')).toBeUndefined()
})

it('ein fremder Aufrufer bekommt nichts und verbraucht nichts; ohne Kennung bekommt niemand etwas', () => {
  const { takeBacks } = setup()
  const { token } = takeBacks.put('davor', 'a')
  expect(takeBacks.take(token, 'b')).toBeUndefined()
  expect(takeBacks.take(token, undefined)).toBeUndefined()
  expect(takeBacks.take(token, 'a')?.item).toBe('davor')
  const nameless = takeBacks.put('davor', undefined)
  expect(takeBacks.take(nameless.token, undefined)).toBeUndefined()
})

it('nach dem Ende ist nichts mehr da, und nichts kommt dazu', () => {
  const { takeBacks, kept, clock } = setup()
  const before = takeBacks.put('davor', 'a')
  takeBacks.dispose()
  const after = takeBacks.put('zu spät', 'a')
  expect(kept.size).toBe(0)
  expect(clock.pending()).toBe(0)
  for (const { token } of [before, after]) expect(takeBacks.take(token, 'a')).toBeUndefined()
})

it('trennt Aufrufer nach ihrer Kennung, nicht nach Session, Verbindung oder Fenster', () => {
  const environment = absolutePath('/projekt')
  const client = (name: string, connection: string) =>
    takeBackHolder({ kind: 'external', client: name as ClientId, connection, environment })
  const agent = (id: string) => takeBackHolder({ kind: 'minimap-agent', agentId: id as AgentId, environment })
  expect(client('a', '1')).toBe(client('a', '2'))
  const plugin = (id: string) => takeBackHolder({ kind: 'extension', id })
  const all = [takeBackHolder({ kind: 'owner' }), client('a', '1'), client('b', '1'), agent('a'), agent('b')]
  expect(new Set([...all, plugin('a'), plugin('b')]).size).toBe(7)
  expect(takeBackHolder({ kind: 'recipient' })).toBeUndefined()
})
