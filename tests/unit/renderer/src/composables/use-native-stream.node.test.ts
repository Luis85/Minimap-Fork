import blocks from '@fixtures/native-agent-sessions/blocks.json'
import { describe, expect, it } from 'vitest'
import { effectScope } from 'vue'
import { parse } from 'valibot'
import { useNativeStream } from '@src/renderer/src/composables/use-native-stream'
import { readNativeBlock } from '@src/shared/sessions/native-blocks'
import { nativeMessage } from '@src/shared/sessions/native-provider'
import { nativeEvent, type NativeEvent } from '@src/shared/sessions/native-session'

const sessionId = '75cc9116-cc41-48df-a12e-8daf5cd164a1'
const config = { cwd: '/repo', model: 'm', profile: 'read-only', effort: null }

function events() {
  let sequence = 0
  const event = (data: object) => parse(nativeEvent, { sessionId, runId: 'one', sequence: ++sequence, ...data })
  const block = (changes: object) =>
    event({ kind: 'block', block: readNativeBlock({ ...blocks.markdown, ...changes }) })
  return [
    event({ kind: 'started', config }),
    event({ kind: 'text-delta', text: 'Erst ' }),
    block({ status: 'streaming' }),
    event({ kind: 'text-delta', text: 'dann ' }),
    // Eine neue Fassung, ein Duplikat: keine neue Zeile, die Antwort läuft weiter.
    block({ version: 2 }),
    block({ version: 2 }),
    event({ kind: 'text-delta', text: 'weiter' }),
    event({ kind: 'completed' })
  ]
}

function stream() {
  const scope = effectScope()
  const result = scope.run(() => useNativeStream())!
  return { ...result, stop: () => scope.stop() }
}
const shape = (rows: { id: string; kind: string }[]) => rows.map(({ id, kind }) => ({ id, kind }))

function turnWithEarlierAttachments() {
  return {
    commandId: 'alt',
    prompt: 'Früherer Auftrag',
    events: [],
    references: parse(nativeMessage.references, [
      ...Array.from({ length: 49 }, (_, index) => ({ kind: 'file', entry: `notiz-${index}.txt` })),
      { kind: 'attachment', name: 'Anhang.txt' }
    ]),
    earlierAttachments: ['Zuvor.txt', 'Anhang.txt', 'Zuvor.txt']
  }
}

describe('Inhaltsblöcke im Strom der nativen Session', () => {
  it('ergibt live und beim Wiederöffnen dieselben Zeilen', () => {
    const recorded: NativeEvent[] = events()
    const live = stream()
    for (const item of recorded) live.append(item)
    const reopened = stream()
    reopened.reset([{ commandId: 'c', prompt: 'P', events: recorded }])
    expect(shape(reopened.rows)).toEqual([{ id: 'uc', kind: 'user' }, ...shape(live.rows)])
    expect(shape(live.rows)).toEqual([
      { id: 'a2', kind: 'assistant' },
      { id: 'b3', kind: 'block' },
      { id: 'a4', kind: 'assistant' },
      { id: 'e8', kind: 'event' }
    ])
    live.stop()
    reopened.stop()
  })
})

describe('Frühere Anhänge im Verlauf der nativen Session', () => {
  it('zeigt die Namen nach den regulären Verweisen in ihrer Reihenfolge und erhält gleiche Namen', () => {
    const turn = turnWithEarlierAttachments()
    const original = structuredClone(turn)
    const reopened = stream()

    reopened.reset([turn])

    expect(reopened.rows).toMatchObject([
      {
        kind: 'user',
        references: [
          ...original.references,
          { kind: 'attachment', name: 'Zuvor.txt' },
          { kind: 'attachment', name: 'Anhang.txt' },
          { kind: 'attachment', name: 'Zuvor.txt' }
        ]
      }
    ])
    expect(turn).toEqual(original)
    reopened.stop()
  })

  it('zeigt die früheren Anhänge beim zweiten Laden einmal und übernimmt sie nicht in die Folgerunde', () => {
    const turn = turnWithEarlierAttachments()
    const following = {
      commandId: 'neu',
      prompt: 'Neuer Auftrag',
      events: [],
      references: parse(nativeMessage.references, [{ kind: 'attachment', name: 'Neu.txt' }])
    }
    const reopened = stream()
    const previous = structuredClone(turn.references)
    const next = structuredClone(following.references)

    reopened.reset([turn])
    reopened.reset([turn, following])

    expect(shape(reopened.rows)).toEqual([
      { id: 'ualt', kind: 'user' },
      { id: 'uneu', kind: 'user' }
    ])
    expect(reopened.rows[0]).toHaveProperty('references.length', 53)
    expect(reopened.rows[0]).toHaveProperty('references', [
      ...previous,
      { kind: 'attachment', name: 'Zuvor.txt' },
      { kind: 'attachment', name: 'Anhang.txt' },
      { kind: 'attachment', name: 'Zuvor.txt' }
    ])
    expect(reopened.rows[1]).toHaveProperty('references', next)
    expect(turn.references).toEqual(previous)
    expect(following.references).toEqual(next)
    reopened.stop()
  })
})
