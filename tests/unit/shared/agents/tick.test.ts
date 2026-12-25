/** Der Takt des mitgelieferten Agenten an den Fällen aus `fixtures/agents/`, und Nachspielen ohne Wirkungen (E152). */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { readBehavior, type BehaviorNode } from '@src/shared/agents/model'
import { agentStatus } from '@src/shared/agents/overview'
import { shippedAgent } from '@src/shared/agents/shipped'
import { tick } from '@src/shared/agents/tick'
import {
  apply,
  emptyWorld,
  knowsMessage,
  pruned,
  replay,
  type AgentInput,
  type JournalEntry
} from '@src/shared/agents/world'

interface Step {
  input: AgentInput
  effects: object[]
  status: string
  fault?: string
}
const { cases } = JSON.parse(readFileSync('fixtures/agents/shipped-agent.json', 'utf8')) as {
  cases: { name: string; steps: Step[] }[]
}
const behavior = readBehavior(shippedAgent.tree) as BehaviorNode

/** Friert ein: Ein Takt, der seine Eingabe änderte, würfe. */
function frozen<T>(value: T): T {
  if (typeof value === 'object' && value !== null) {
    Object.freeze(value)
    Object.values(value).forEach(frozen)
  }
  return value
}

function play(steps: readonly Step[]) {
  const journal: JournalEntry[] = []
  let world = frozen(emptyWorld())
  const seen = steps.map(({ input }, at) => {
    const result = tick(behavior, world, frozen(input))
    expect(tick(behavior, world, input)).toEqual(result)
    const entry: JournalEntry = { kind: 'tick', at, input, ...result }
    journal.push(entry)
    world = frozen(apply(world, entry))
    return { ...result, ...agentStatus(world) }
  })
  return { journal, world, seen }
}

describe('Takt des mitgelieferten Agenten', () => {
  it.each(cases)('$name', ({ steps }) => {
    const { journal, world, seen } = play(steps)
    for (const [index, step] of steps.entries()) {
      const now = seen[index]!
      expect(now.effects, `Schritt ${index + 1}`).toHaveLength(step.effects.length)
      expect(now.effects, `Schritt ${index + 1}`).toMatchObject(step.effects)
      expect({ status: now.status, fault: now.fault }, `Schritt ${index + 1}`).toEqual({
        status: step.status,
        fault: step.fault
      })
    }
    expect(replay(journal.map((entry) => JSON.parse(JSON.stringify(entry)) as JournalEntry))).toEqual(world)
  })

  it('nennt für „Warum?“ nur die Schritte des Astes, der entschied, und behält sie beim Warten', () => {
    const { world } = play(cases[0]!.steps)
    expect(world.why).toEqual({
      at: 1,
      steps: [
        { kind: 'fact', predicate: 'message-unanswered', holds: true },
        { kind: 'fact', predicate: 'brain-connected', holds: false },
        { kind: 'action', action: 'read', status: 'success' },
        { kind: 'action', action: 'reply', status: 'success' }
      ]
    })
  })

  it('kennt nach dem Kürzen alte Nachrichten noch und behält Offenes ganz', () => {
    const answered = Array.from({ length: 30 }, (_, index) =>
      cases[0]!.steps.map(({ input }) => ({
        ...(JSON.parse(JSON.stringify(input).replaceAll('m1', `n${index}`)) as AgentInput)
      }))
    ).flat()
    const steps = [...answered, ...cases[2]!.steps.slice(0, 2).map(({ input }) => input)]
    const { world } = play(steps.map((input) => ({ input, effects: [], status: '' })))
    const short = pruned(world)
    expect(short.chats['c1']!.messages).toHaveLength(20)
    expect(short.chats['c1']!.messages.at(-1)).toMatchObject({ id: 'm1', state: 'in-thought' })
    expect(Object.keys(short.chats['c1']!.receipts)).toContain('thought:m1')
    expect(knowsMessage(short, 'c1', 'n0')).toBe(true)
    expect(replay([{ kind: 'world', at: 0, world: short }])).toEqual(short)
  })
})
