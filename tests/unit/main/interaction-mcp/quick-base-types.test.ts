// Ticket 52: Die 13 Basistypen aus specs/mcp/README.md (die elf aus quick.mjs all, dazu style und architecture) über
// die Register geprüft: get_docs `quick/<typ>` nennt Beispiel und Fehler, das Beispiel legt über den echten MCP-Prozess
// genau eine Seite an, der Chat zeigt denselben Stand als Baustein seines Typs (`frameItemOf`, wie im nativen Verlauf),
// und der Terminal-Link öffnet nur in der eigenen Session. Fehlerfälle: abgewiesener Inhalt ohne Seite, Link einer
// fremden Session oder unbekannten ID. Abbruchfälle: Transportabbruch ist keine Antwort, eine geschlossene Seite nimmt
// keine Antwort mehr an.
import c4 from '@fixtures/agent-driven-interactions/c4/architecture.json'
import batch from '@fixtures/agent-driven-interactions/quick/batch.json'
import budget from '@fixtures/agent-driven-interactions/quick/budget.json'
import bug from '@fixtures/agent-driven-interactions/quick/bug.json'
import choice from '@fixtures/agent-driven-interactions/quick/choice.json'
import grilling from '@fixtures/agent-driven-interactions/quick/grilling.json'
import handoff from '@fixtures/agent-driven-interactions/quick/handoff.json'
import matrix from '@fixtures/agent-driven-interactions/quick/matrix.json'
import quiz from '@fixtures/agent-driven-interactions/quick/quiz.json'
import report from '@fixtures/agent-driven-interactions/quick/report.json'
import scope from '@fixtures/agent-driven-interactions/quick/scope.json'
import sources from '@fixtures/agent-driven-interactions/quick/sources.json'
import style from '@fixtures/agent-driven-interactions/quick/style.json'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { createDocs, createStoredController, type StoredController } from '@src/main/interaction-mcp'
import { linkTarget } from '@src/renderer/src/interactions/terminal-target'
import { C4_INPUT_RULES } from '@src/shared/interactions/quick/architecture'
import { frameItemOf, type FrameItem } from '@src/shared/interactions/frame'
import { eventIdFrom, interactionIdFrom } from '@src/shared/interactions/ids'
import { QUICK_TYPE_NAMES, type QuickTypeName } from '@src/shared/interactions/quick'
import { interactionLink } from '@src/shared/interactions/terminal-link'
import { isRecord } from '@src/shared/util/as-object'
import { memoryInteractionStore } from '../../../fakes/interaction-store'
import { applyChange, invalidCases } from '../../shared/interactions/c4/c4.testutil'
import { sessionA, sessionB, startHarness, type Harness } from './harness'

const T0 = Date.parse('2026-12-20T10:00:00Z')
let controller: StoredController
let harness: Harness

beforeEach(async () => {
  let ids = 0
  let events = 0
  controller = createStoredController(
    {
      now: () => T0,
      newId: () => interactionIdFrom(`i${++ids}`)!,
      newEventId: () => eventIdFrom(`e${++events}`)!
    },
    memoryInteractionStore(() => T0).store
  )
  harness = await startHarness(createDocs({ controller }))
})

afterEach(async () => {
  controller.dispose()
  await harness.dispose()
})

interface Row {
  name: string
  content: unknown
  path: string
}

// Die Fehlerfälle von architecture stehen als Änderungen am C4-Beispiel in seiner Fixture (Ticket 49).
const architectureRows: Row[] = invalidCases
  .filter((row) => row.rule !== 'form' && row.rule !== 'too_large')
  .map((row) => {
    const model: Record<string, unknown> = structuredClone(c4.model)
    for (const change of row.change) applyChange(model, change)
    return { name: row.name, content: { type: 'architecture', ...model }, path: `/content${row.path}` }
  })

/** Die 13 Basistypen mit ihren abgewiesenen Inhalten. */
const BASE = {
  choice: choice.invalid,
  budget: budget.invalid,
  scope: scope.invalid,
  sources: sources.invalid,
  matrix: matrix.invalid,
  batch: batch.invalid,
  bug: bug.invalid,
  handoff: handoff.invalid,
  grilling: grilling.invalid,
  quiz: quiz.invalid,
  report: report.invalid,
  style: style.invalid,
  architecture: architectureRows
} satisfies Partial<Record<QuickTypeName, readonly unknown[]>>

const BASE_TYPES = Object.keys(BASE) as (keyof typeof BASE)[]
const INFORMATIONAL: readonly string[] = ['quiz', 'report', 'architecture']

const rowsOf = (list: readonly unknown[]): Row[] =>
  list.flatMap((row) =>
    isRecord(row) && isRecord(row['content'])
      ? [{ name: String(row['name']), content: row['content'], path: String(row['path']) }]
      : []
  )

type Agent = Awaited<ReturnType<Harness['agent']>>

/** Der kopierbare Aufruf aus get_docs `quick/<typ>`. */
async function exampleCall(agent: Agent, type: string): Promise<Record<string, unknown>> {
  const doc = (await agent.call('get_docs', { path: `quick/${type}` })).structured
  const call = isRecord(doc['example']) && isRecord(doc['example']['call']) ? doc['example']['call'] : {}
  return isRecord(call['arguments']) ? call['arguments'] : {}
}

/** Der Stand, den der Chat zeigt: dasselbe `frameItemOf` wie der native Verlauf und die Großansicht. */
function chatItem(id: string): FrameItem {
  const interaction = controller.book().interactions[interactionIdFrom(id)!]
  const item = interaction && frameItemOf(interaction)
  if (!item) throw new Error(`kein Baustein für ${id}`)
  return item
}

describe('Die 13 Basistypen gegen get_docs, Chat und Terminal-Link', () => {
  it('nennt genau die 13 registrierten Basistypen', () => {
    expect(BASE_TYPES).toHaveLength(13)
    for (const type of BASE_TYPES) expect(QUICK_TYPE_NAMES).toContain(type)
    expect(Object.keys(C4_INPUT_RULES).length).toBeGreaterThan(0)
  })

  it.each(BASE_TYPES)('%s: get_docs nennt Beispiel und Fehler', async (type) => {
    const agent = await harness.agent()
    const doc = await agent.call('get_docs', { path: `quick/${type}` })
    expect(doc.isError).toBe(false)
    expect(doc.structured).toMatchObject({ example: { call: { name: 'create_interaction' } } })
    expect(Array.isArray(doc.structured['errors']) && doc.structured['errors'].length > 0, type).toBe(true)
  })

  it('architecture nennt den Auftrag aus bestätigten Hinweisen als einzige Rückmeldung', async () => {
    const agent = await harness.agent()
    const returns = String((await agent.call('get_docs', { path: 'quick/architecture' })).structured['returns'])
    expect(returns).toContain('architecture_order')
    for (const field of ['revision', 'version', 'viewId', 'findings', 'text']) expect(returns).toContain(field)
  })

  it.each(BASE_TYPES)('%s: das Beispiel legt eine Seite an, die Chat und Terminal-Link gleich zeigen', async (type) => {
    const agent = await harness.agent()
    const created = await agent.call('create_interaction', await exampleCall(agent, type))
    expect(created).toMatchObject({ isError: false, structured: { version: 1 } })
    const id = String(created.structured['interactionId'])
    expect(created.structured['state']).toBe(INFORMATIONAL.includes(type) ? 'published' : 'pending')

    const item = chatItem(id)
    expect(item).toMatchObject({ interactionId: id, version: 1, block: type, sessionId: sessionA })
    const link = interactionLink(interactionIdFrom(id)!)
    expect(linkTarget([item], sessionA, link)).toEqual({ item })
    expect(linkTarget([item], sessionB, link)).toEqual({ reason: 'other-session' })
    expect(linkTarget([item], sessionA, 'minimap://interaction/unbekannt')).toEqual({ reason: 'unknown' })
    expect(linkTarget([item], sessionA, `${link}/weiter`)).toEqual({ reason: 'unknown' })
  })

  it.each(BASE_TYPES)(
    '%s: ein abgewiesener Inhalt nennt Pfad, Regel und quick/<typ> und legt keine Seite an',
    async (type) => {
      const agent = await harness.agent()
      const rows = rowsOf(BASE[type])
      expect(rows.length, type).toBeGreaterThan(0)
      for (const [index, row] of rows.entries()) {
        const refused = await agent.call('create_interaction', { requestKey: `k${index}`, content: row.content })
        expect(refused, row.name).toMatchObject({
          isError: true,
          structured: { reason: 'invalid_input', path: row.path, rule: expect.any(String), docs: `quick/${type}` }
        })
      }
      expect((await agent.call('list_interactions')).structured['interactions']).toEqual([])
    }
  )

  it.each(BASE_TYPES)(
    '%s: Abbruch des Wartens ist keine Antwort, eine geschlossene Seite nimmt keine an',
    async (type) => {
      const agent = await harness.agent()
      const created = await agent.call('create_interaction', await exampleCall(agent, type))
      const interactionId = String(created.structured['interactionId'])
      const abort = new AbortController()
      const waiting = agent.call('wait_for_response', { interactionId, afterSequence: 0, waitMs: 20_000 }, abort.signal)
      abort.abort()
      await expect(waiting).rejects.toThrow()
      const state = (await agent.call('get_state', { interactionId })).structured
      expect(state['state']).toBe(created.structured['state'])
      expect((await agent.call('get_response', { interactionId, afterSequence: 0 })).structured['events']).toEqual([])

      const close = { requestKey: 'close-1', interactionId, revision: state['revision'], reason: 'cancelled' }
      const closed = await agent.call('close_interaction', close)
      expect(closed.isError, JSON.stringify([state, closed.structured])).toBe(false)
      expect((await agent.call('get_state', { interactionId })).structured['state']).toBe('closed')
      const late = controller.submit(interactionIdFrom(interactionId)!, {
        eventId: 'late',
        version: 1,
        kind: 'request',
        payload: { action: 'late' }
      })
      expect('reason' in late).toBe(true)
    }
  )
})
