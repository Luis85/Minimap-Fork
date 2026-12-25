/** Das Schema des Baums: ein geschlossener Satz von Knoten; ein Fehler ist sichtbar, auch in einem Ast, den nichts erreicht. */
import * as v from 'valibot'
import { describe, expect, it } from 'vitest'
import { AGENT_OPERATIONS } from '@src/shared/agent-api/catalog'
import { readBehavior } from '@src/shared/agents/model'
import { shippedAgent } from '@src/shared/agents/shipped'

const unanswered = { type: 'fact', predicate: 'message-unanswered' }
const invalid = { reason: 'behavior-invalid' }
const beside = (node: unknown) => ({ type: 'selector', children: [{ type: 'wait' }, node] })

describe('Verhalten als Daten', () => {
  it('nimmt den Baum des mitgelieferten Agenten an', () => {
    expect(readBehavior(shippedAgent.tree)).toEqual(shippedAgent.tree)
  })

  it.each([
    ['kein Knoten', undefined],
    ['unbekannter Knoten', { type: 'shout' }],
    ['noch nicht gebauter Knoten', { type: 'call', id: 'x', operation: 'sessions.start' }],
    ['unbekanntes Prädikat', { type: 'fact', predicate: 'moon-is-full' }],
    ['Sequenz ohne Kinder', { type: 'sequence', children: [] }],
    ['Antwort ohne Vorlage', { type: 'reply', id: 'x' }],
    ['Operation, die es nicht gibt', { type: 'read', id: 'x', operation: 'access.grant' }],
    ['Operation mit Bild', { type: 'read', id: 'x', operation: 'view.capture' }],
    ['Operation nur für eigene Läufe', { type: 'read', id: 'x', operation: 'interactions.state' }],
    ['Operation mit Pflichtfeld', { type: 'read', id: 'x', operation: 'ecs.simulate' }],
    ['zusätzliches Feld', { type: 'think', id: 'x', allowed: ['sessions.*'] }]
  ])('lehnt ab: %s', (_name, node) => {
    expect(readBehavior(beside(node))).toEqual(invalid)
  })

  it('lehnt eine doppelte Kennung ab: Zwei Wirkungen hätten denselben Schlüssel', () => {
    const think = { type: 'think', id: 'x' }
    expect(readBehavior({ type: 'selector', children: [think, think] })).toEqual(invalid)
  })

  it('lehnt ein Ereignis vor einem Knoten ab, der über den Takt hinaus wartet (Spike 70, Z8)', () => {
    const received = { type: 'fact', predicate: 'message-received' }
    const read = { type: 'read', id: 'view', operation: 'view.show' }
    const reply = { type: 'reply', id: 'offer', template: 'offer' }
    expect(readBehavior({ type: 'sequence', children: [received, read] })).toEqual(invalid)
    expect(readBehavior({ type: 'sequence', children: [received, reply] })).toMatchObject({ type: 'sequence' })
    expect(readBehavior({ type: 'sequence', children: [unanswered, read] })).toMatchObject({ type: 'sequence' })
  })
  it('findet das Ereignis auch tiefer im Ast und nur in der Sequenz, in der danach etwas wartet', () => {
    const received = { type: 'fact', predicate: 'message-received' }
    const think = { type: 'think', id: 'x' }
    const sequence = (...children: unknown[]) => ({ type: 'sequence', children })
    const selector = (...children: unknown[]) => ({ type: 'selector', children })
    expect(readBehavior(sequence(selector(received), selector(unanswered, think)))).toEqual(invalid)
    expect(readBehavior(selector(unanswered, sequence(unanswered, sequence(received, think))))).toEqual(invalid)
    expect(readBehavior(sequence(think, received))).toMatchObject({ type: 'sequence' })
    expect(readBehavior(selector(received, think))).toMatchObject({ type: 'selector' })
  })

  it('`read` ruft ohne Eingabe und ohne Lauf: Erlaubt ist nur, was so antworten kann (ABGLEICH-6)', () => {
    const readable = AGENT_OPERATIONS.filter(
      ({ id }) => !('reason' in readBehavior({ type: 'read', id: 'x', operation: id }))
    )
    expect(readable.map(({ id }) => id)).toEqual(expect.arrayContaining(['view.show', 'ecs.inspect', 'core.status']))
    for (const { id, callers, input } of readable) {
      expect(callers, id).toBeUndefined()
      expect(v.is(input, {}), id).toBe(true)
    }
  })
})

/** AGENT-15: Ein Baum aus einem geklonten Projekt kommt vor der Aktivierung hierher; er darf den Hauptprozess nicht aufhalten. */
describe('Grenzen des Baums', () => {
  /** `levels` Ebenen: Sequenzen mit je einem Kind, zuletzt `wait`. */
  function nested(levels: number): unknown {
    let node: unknown = { type: 'wait' }
    for (let level = 1; level < levels; level++) node = { type: 'sequence', children: [node] }
    return node
  }
  /** Eine Wurzel mit Ästen zu je 100 Knoten; zusammen `count` Knoten. */
  function wide(count: number): unknown {
    const children: unknown[] = []
    for (let left = count - 1; left > 0; left -= 100)
      children.push({ type: 'selector', children: Array(Math.min(left, 100) - 1).fill({ type: 'wait' }) })
    return { type: 'selector', children }
  }

  it('nimmt 64 Ebenen an und lehnt die 65. ab', () => {
    expect(readBehavior(nested(64))).toMatchObject({ type: 'sequence' })
    expect(readBehavior(nested(65))).toEqual(invalid)
  })

  it('nimmt 1000 Knoten an und lehnt mehr ab', () => {
    expect(readBehavior(wide(1000))).toMatchObject({ type: 'selector' })
    expect(readBehavior(wide(1001))).toEqual(invalid)
  })

  it.each([1_600, 100_000])('lehnt %i Ebenen ab, statt zu werfen', (levels) => {
    expect(readBehavior(nested(levels))).toEqual(invalid)
  })

  it('lehnt einen Baum ab, der sich selbst enthält', () => {
    const loop: { type: string; children: unknown[] } = { type: 'sequence', children: [] }
    loop.children.push(loop)
    expect(readBehavior(loop)).toEqual(invalid)
  })
})
