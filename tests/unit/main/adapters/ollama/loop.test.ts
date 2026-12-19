import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { silentlyTruncated, STEP_LIMIT } from '@src/main/adapters/ollama/run'
import { chatLines } from '@tests/fakes/ollama-server'
import {
  chatBodies,
  cleanUp,
  folders,
  local,
  newSession,
  provider,
  recorder,
  server,
  startInput
} from './ollama-harness'

afterEach(cleanUp)

async function opened(options: Parameters<typeof server>[0] = {}, contextLength?: number) {
  const fake = await server(options)
  const { data, cwd } = await folders()
  const made = provider(fake.port, data, contextLength)
  const record = recorder()
  const sessionId = newSession()
  const snapshot = await made.native.open({ sessionId, accountId: local, cwd }, record.emit)
  if (!('value' in snapshot)) throw new Error('nicht geöffnet')
  return { fake, data, cwd, made, record, sessionId, snapshot: snapshot.value }
}

describe('Die Schleife von Ollama', () => {
  it('ruft ein Werkzeug, gibt das Ergebnis als Nachricht `tool` zurück und endet mit der Antwort', async () => {
    const { fake, data, cwd, made, record, sessionId, snapshot } = await opened()
    const input = startInput(sessionId, cwd, 'Wie heißt das Projekt?')
    expect(await made.native.start(input)).toEqual({ value: true })
    expect(await record.ended(input.runId)).toMatchObject({ kind: 'completed' })
    expect(record.kinds()).toEqual([
      'started',
      'context-usage',
      'tool',
      'tool',
      'text-delta',
      'context-usage',
      'usage',
      'completed'
    ])
    expect(record.events.map((event) => event.sequence)).toEqual([1, 2, 3, 4, 5, 6, 7, 8])
    expect(record.events[3]).toMatchObject({
      tool: { actionId: 'call_ceioyzdk', action: 'read', target: 'README.md', status: 'completed' }
    })
    // Die Aufzeichnung meldet 146 und 182 Prompt-Tokens; der Ersatz hebt jede Runde auf ein Token je 4 gesendete
    // Zeichen an, und der Systemprompt nennt den Arbeitsordner: Unter macOS und Windows ist der Pfad von `tmpdir()`
    // länger als unter Linux. Die Summe zählt beide Runden, die Belegung nur die letzte (mit ihren 13 Ausgabe-Tokens).
    const last = record.events.at(-3)
    const total = record.events.at(-2)
    expect(last).toMatchObject({ kind: 'context-usage', usage: { limit: 8192 } })
    expect(total).toMatchObject({ kind: 'usage', outputTokens: 21 + 13 })
    const secondPrompt = last?.kind === 'context-usage' && last.usage ? last.usage.used - 13 : 0
    const firstPrompt = total?.kind === 'usage' ? total.inputTokens - secondPrompt : 0
    expect(secondPrompt).toBeGreaterThanOrEqual(182)
    expect(firstPrompt).toBeGreaterThanOrEqual(146)
    const [first, second] = chatBodies(fake.requests)
    expect(first).toMatchObject({ model: 'qwen3:1.7b', stream: true, think: false, options: { num_ctx: 8192 } })
    expect((first!['tools'] as unknown[]).length).toBe(5)
    // Systemprompt nach G17: mit AGENTS.md, nie CLAUDE.md.
    expect(first!.messages[0]).toMatchObject({ role: 'system' })
    expect(first!.messages[0]!.content).toContain('Regel aus AGENTS')
    expect(first!.messages[0]!.content).not.toContain('CLAUDE')
    expect(made.prompt(sessionId)).toBe(first!.messages[0]!.content)
    expect(second!.messages.at(-1)).toEqual({
      role: 'tool',
      content: '1: # README.md',
      tool_call_id: 'call_ceioyzdk',
      tool_name: 'read_file'
    })
    // Der volle Kontext liegt in der eigenen Datei (G10), der Systemprompt nicht unter den Nachrichten (G36).
    const file = JSON.parse(await readFile(join(data, `${snapshot.threadId}.json`), 'utf8'))
    expect(file.model).toBe('qwen3:1.7b')
    expect(file.messages.map((item: { role: string }) => item.role)).toEqual(['user', 'assistant', 'tool', 'assistant'])
  })

  it('lässt ein Modell ohne Werkzeuge ohne Werkzeuge und ohne Denken laufen (G6)', async () => {
    const { fake, cwd, made, record, sessionId } = await opened()
    const input = startInput(sessionId, cwd, 'Hallo', { model: 'gemma3:1b' })
    expect(await made.native.start(input)).toEqual({ value: true })
    expect(await record.ended(input.runId)).toMatchObject({ kind: 'completed' })
    const [body] = chatBodies(fake.requests)
    expect(body).not.toHaveProperty('tools')
    expect(body).not.toHaveProperty('think')
    expect(body!.messages[0]!.content).toContain('no tools')
  })

  it('schreibt beim Start in die Laufkonfiguration, ob das Modell Werkzeuge und Denken kann (G37)', async () => {
    const { cwd, made, record, sessionId } = await opened()
    const chat = startInput(sessionId, cwd, 'Hallo', { model: 'gemma3:1b' })
    await made.native.start(chat)
    await record.ended(chat.runId)
    expect(record.events.find((event) => event.kind === 'started')).toMatchObject({
      config: { model: 'gemma3:1b', abilities: { tools: false, thinking: false } }
    })
    const other = await opened()
    const tools = startInput(other.sessionId, other.cwd, 'Hallo')
    await other.made.native.start(tools)
    await other.record.ended(tools.runId)
    expect(other.record.events.find((event) => event.kind === 'started')).toMatchObject({
      config: { model: 'qwen3:1.7b', abilities: { tools: true, thinking: true } }
    })
  })

  it('denkt nur mit eingeschaltetem Schalter und nur bei Modellen mit `thinking` (G20)', async () => {
    const { fake, cwd, made, record, sessionId } = await opened()
    expect(
      await made.native.start(startInput(sessionId, cwd, '2+2?', { model: 'llama3.2:1b', effort: 'high' }))
    ).toEqual({ reason: 'unsupported' })
    const input = startInput(sessionId, cwd, '2+2?', { effort: 'high' })
    expect(await made.native.start(input)).toEqual({ value: true })
    expect(await record.ended(input.runId)).toMatchObject({ kind: 'completed' })
    expect(chatBodies(fake.requests)[0]).toMatchObject({ think: true })
    const thinking = record.events.filter((event) => event.kind === 'thinking-delta')
    expect(thinking.length).toBeGreaterThan(10)
    expect(record.kinds().indexOf('thinking-delta')).toBeLessThan(record.kinds().indexOf('text-delta'))
  })

  it('bietet im Profil „nur lesen“ nur die lesenden Werkzeuge an', async () => {
    const { fake, cwd, made, record, sessionId } = await opened()
    const input = startInput(sessionId, cwd, 'Lies', { profile: 'read-only' })
    await made.native.start(input)
    await record.ended(input.runId)
    const tools = chatBodies(fake.requests)[0]!['tools'] as { function: { name: string } }[]
    expect(tools.map((tool) => tool.function.name)).toEqual(['read_file', 'list_dir', 'search'])
  })

  it('endet nach 25 Werkzeugaufrufen mit „Schrittgrenze erreicht“, und eine neue Nachricht setzt fort (G27)', async () => {
    let looping = true
    const call = (count: number) => ({ id: `call_${count}`, name: 'read_file', arguments: { path: 'README.md' } })
    const { fake, cwd, made, record, sessionId } = await opened({
      script: (_, count) =>
        looping ? { lines: chatLines({ calls: [call(count)] }) } : { lines: chatLines({ text: ['Fertig.'] }) }
    })
    const input = startInput(sessionId, cwd, 'Lies immer weiter')
    await made.native.start(input)
    expect(await record.ended(input.runId)).toMatchObject({ kind: 'failed', reason: 'step-limit', reusable: true })
    expect(made.tools.calls).toHaveLength(STEP_LIMIT)
    expect(chatBodies(fake.requests)).toHaveLength(STEP_LIMIT + 1)
    looping = false
    const next = startInput(sessionId, cwd, 'Mach weiter')
    expect(await made.native.start(next)).toEqual({ value: true })
    expect(await record.ended(next.runId)).toMatchObject({ kind: 'completed' })
    const last = chatBodies(fake.requests).at(-1)!
    // Der übersprungene Aufruf hat eine Antwort, der Kontext bleibt vollständig.
    expect(last.messages.at(-2)).toMatchObject({ role: 'tool', content: expect.stringContaining('step limit') })
    expect(last.messages.at(-1)).toEqual({ role: 'user', content: 'Mach weiter' })
  })

  it('endet mit „Kontext voll“, wenn Prompt und Antwort `num_ctx` erreichen (G7)', async () => {
    const { cwd, made, record, sessionId } = await opened(
      { script: () => ({ lines: chatLines({ text: ['Zu viel'], promptTokens: 4000, outputTokens: 96 }) }) },
      4096
    )
    const input = startInput(sessionId, cwd, 'Lang')
    await made.native.start(input)
    expect(await record.ended(input.runId)).toMatchObject({ kind: 'failed', reason: 'context-full' })
    expect(record.events.find((event) => event.kind === 'context-usage')).toMatchObject({
      usage: { used: 4096, limit: 4096 }
    })
  })

  it('endet mit „Kontext voll“, wenn Ollama den Prompt still kürzt (G33)', async () => {
    const call = { id: 'call_1', name: 'read_file', arguments: { path: 'README.md' } }
    const { cwd, made, record, sessionId } = await opened({
      script: (_, count) =>
        count === 0
          ? { lines: chatLines({ calls: [call], promptTokens: 300, outputTokens: 50 }) }
          : { lines: chatLines({ text: ['Vergessen'], promptTokens: 200, outputTokens: 10 }) }
    })
    const input = startInput(sessionId, cwd, 'Lies')
    await made.native.start(input)
    expect(await record.ended(input.runId)).toMatchObject({ kind: 'failed', reason: 'context-full' })
  })

  // Systemprompt und Werkzeuge entstehen je Lauf neu: Nur lesen bietet weniger Werkzeuge an, der Prompt schrumpft.
  it('vergleicht die Prompt-Tokens nur innerhalb eines Laufs, nie mit dem vorigen Lauf (G33)', async () => {
    const { fake, cwd, made, record, sessionId } = await opened({
      script: (_, count) => ({
        lines: chatLines({ text: ['Antwort'], promptTokens: count === 0 ? 500 : 120, outputTokens: 40 })
      })
    })
    const first = startInput(sessionId, cwd, 'Erste')
    await made.native.start(first)
    expect(await record.ended(first.runId)).toMatchObject({ kind: 'completed' })
    const second = startInput(sessionId, cwd, 'Zweite', { profile: 'read-only' })
    await made.native.start(second)
    expect(await record.ended(second.runId)).toMatchObject({ kind: 'completed' })
    const [before, after] = chatBodies(fake.requests)
    expect((after!['tools'] as unknown[]).length).toBeLessThan((before!['tools'] as unknown[]).length)
  })

  it('läuft weiter, solange der Prompt mindestens so lang ist wie die vorige Runde (G33)', async () => {
    const call = { id: 'call_1', name: 'read_file', arguments: { path: 'README.md' } }
    const { cwd, made, record, sessionId } = await opened({
      script: (_, count) =>
        count === 0
          ? { lines: chatLines({ calls: [call], promptTokens: 300, outputTokens: 50 }) }
          : { lines: chatLines({ text: ['Fertig'], promptTokens: 350, outputTokens: 10 }) }
    })
    const input = startInput(sessionId, cwd, 'Lies')
    await made.native.start(input)
    expect(await record.ended(input.runId)).toMatchObject({ kind: 'completed' })
  })

  // Gemessen mit Ollama 0.40.24 und qwen3:1.7b mit `think: true`: Runde 1 zählte 31 Prompt- und 426 Ausgabe-Tokens
  // (1117 Zeichen Denken, 14 Zeichen Text), Runde 2 nur 62 Prompt-Tokens. `eval_count` enthält das Denken, das nie
  // zurückgeht; die Untergrenze ist darum nur der vorige Prompt.
  it('nimmt als Untergrenze nur den Prompt der vorigen Runde, nie ihre Ausgabe mit dem Denken (G33)', () => {
    expect(silentlyTruncated(31, 62, 200)).toBe(false)
    expect(silentlyTruncated(31, 30, 200)).toBe(true)
    expect(silentlyTruncated(0, 0, 10_000)).toBe(false)
  })

  it('läuft nach einer Runde mit Denken weiter, obwohl der nächste Prompt unter Prompt und Ausgabe liegt (G33)', async () => {
    const call = { id: 'call_1', name: 'read_file', arguments: { path: 'README.md' } }
    // Die gemessenen Zahlen um den Systemprompt der Schleife erhöht (rund 100 Tokens), den die Messung nicht hatte.
    const { cwd, made, record, sessionId } = await opened({
      script: (_, count) =>
        count === 0
          ? {
              lines: chatLines({
                thinking: ['x'.repeat(1117)],
                text: ['Ich lese nach.'],
                calls: [call],
                promptTokens: 131,
                outputTokens: 426
              })
            }
          : { lines: chatLines({ text: ['Fertig'], promptTokens: 162, outputTokens: 10 }) }
    })
    const input = startInput(sessionId, cwd, 'Lies', { effort: 'high' })
    await made.native.start(input)
    expect(await record.ended(input.runId)).toMatchObject({ kind: 'completed' })
  })

  it('endet auch nach einer Runde mit Denken mit „Kontext voll“, wenn der Prompt unter den vorigen fällt (G33)', async () => {
    const call = { id: 'call_1', name: 'read_file', arguments: { path: 'README.md' } }
    const { cwd, made, record, sessionId } = await opened({
      script: (_, count) =>
        count === 0
          ? {
              lines: chatLines({ thinking: ['x'.repeat(1117)], calls: [call], promptTokens: 300, outputTokens: 426 })
            }
          : { lines: chatLines({ text: ['Vergessen'], promptTokens: 250, outputTokens: 10 }) }
    })
    const input = startInput(sessionId, cwd, 'Lies', { effort: 'high' })
    await made.native.start(input)
    expect(await record.ended(input.runId)).toMatchObject({ kind: 'failed', reason: 'context-full' })
  })

  // Gemessen mit Ollama 0.40.24 und gemma3:1b bei `num_ctx` 512: 3020 Zeichen ergaben 259 Prompt-Tokens, die vorige
  // Runde 90 und 3; `done_reason` war `stop`. Erst die Untergrenze je Zeichen erkennt die Kürzung.
  it('endet mit „Kontext voll“, wenn der Prompt weniger Tokens zählt, als seine Zeichen mindestens ergeben (G33)', async () => {
    const { fake, cwd, made, record, sessionId } = await opened({
      script: (_, count) => ({
        lines: chatLines({
          text: ['Hi!'],
          promptTokens: count === 0 ? 90 : 259,
          outputTokens: count === 0 ? 3 : 127
        })
      })
    })
    const first = startInput(sessionId, cwd, 'Hallo', { model: 'gemma3:1b' })
    await made.native.start(first)
    // Eine gewöhnliche Runde (rund 230 Zeichen, 90 Tokens) läuft durch.
    expect(await record.ended(first.runId)).toMatchObject({ kind: 'completed' })
    const sent = chatBodies(fake.requests)[0]!.messages.reduce((sum, message) => sum + message.content.length, 0)
    expect(sent).toBeLessThan(90 * 8)
    const long = 'x'.repeat(3020 - sent - 'Hi!'.length)
    const second = startInput(sessionId, cwd, long, { model: 'gemma3:1b' })
    await made.native.start(second)
    expect(await record.ended(second.runId)).toMatchObject({ kind: 'failed', reason: 'context-full' })
    const chars = chatBodies(fake.requests)[1]!.messages.reduce((sum, message) => sum + message.content.length, 0)
    expect(chars).toBe(3020)
  })

  it('wertet `done_reason: length` als „Kontext voll“', async () => {
    const { cwd, made, record, sessionId } = await opened({
      script: () => ({ lines: chatLines({ text: ['Abgeschn'], doneReason: 'length' }) })
    })
    const input = startInput(sessionId, cwd, 'Lang')
    await made.native.start(input)
    expect(await record.ended(input.runId)).toMatchObject({ kind: 'failed', reason: 'context-full' })
  })
})
