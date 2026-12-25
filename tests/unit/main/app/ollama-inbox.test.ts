/**
 * Vom Anbieter im Profil bis zum Modell (agent-inbox/61): der Zusammenbau der App meldet Ollama im Register an, die
 * Inbox findet es dort, und ein Auftrag läuft über echtes HTTP mit den echten Werkzeugen.
 */
import { mkdtemp, readFile, realpath, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, it, onTestFinished } from 'vitest'
import { ollamaParts } from '@src/main/app/ollama-host-parts'
import { createProviderRegistry } from '@src/main/providers'
import { inboxProviderId } from '@src/shared/agent-inbox/model'
import type { TurnEvent } from '@src/shared/agent-provider'
import { absolutePath } from '@src/shared/brands'
import { chatLines, closedPort, startOllamaServer } from '@tests/fakes/ollama-server'
import { sid } from '@tests/fakes/session-id'

async function composed(port: number) {
  const base = await realpath(await mkdtemp(join(tmpdir(), 'minimap-ollama-inbox-')))
  onTestFinished(() => rm(base, { recursive: true, force: true }))
  const values: Record<string, unknown> = { ollamaPort: port, ollamaContexts: {} }
  const settings = () => ({ get: (key: string) => values[key] }) as never
  const foreign = { tools: async () => [], end: async () => {}, dispose: async () => {} } as never
  const runGit = async () => ({ exitCode: 1, stdout: '', stderr: '' }) as never
  const appFiles = { file: (...parts: string[]) => join(base, 'daten', ...parts) }
  const registry = createProviderRegistry()
  registry.register(ollamaParts({ id: 'linux', runGit }, appFiles, settings, undefined, foreign).instance)
  return { cwd: absolutePath(base), agent: registry.agent(inboxProviderId('ollama')!)! }
}

it('ein Agent mit Ollama schreibt im Ordner und antwortet', async () => {
  const server = await startOllamaServer({
    script: (_request, count) => ({
      lines: count
        ? chatLines({ text: ['{"kind":"reply","body":"Fertig"}'] })
        : chatLines({ calls: [{ name: 'write_file', arguments: { path: 'neu/a.md', content: 'Neu' } }] })
    })
  })
  onTestFinished(() => server.close())
  const { cwd, agent } = await composed(server.port)
  expect(await agent.authStatus()).toBe('signed-in')
  const events: TurnEvent[] = []
  const input = {
    cwd,
    threadId: 'thread',
    agentId: 'agent',
    deliveryId: 'delivery',
    runId: 'run',
    session: { kind: 'new' as const, id: sid('11111111-1111-4111-8111-111111111111') },
    prompt: 'Lege die Datei an.',
    capabilityProfile: 'workspace' as const,
    model: 'qwen3:1.7b',
    deadline: Date.now() + 60_000
  }
  for await (const event of agent.turns!.startTurn(input, new AbortController().signal)) events.push(event)
  expect(events.at(-1)).toMatchObject({ kind: 'result', decision: { kind: 'reply', body: 'Fertig' } })
  expect(await readFile(join(cwd, 'neu', 'a.md'), 'utf8')).toBe('Neu')
})

it('läuft Ollama nicht, ist der Anbieter nicht verfügbar', async () => {
  const { agent } = await composed(await closedPort())
  expect(await agent.authStatus()).toBe('unavailable')
})
