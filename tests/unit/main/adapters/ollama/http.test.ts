import { afterEach, describe, expect, it } from 'vitest'
import { ollamaHttp } from '@src/main/adapters/ollama/http'
import { closedPort, startOllamaServer, type OllamaServerOptions } from '@tests/fakes/ollama-server'

const servers: { close(): Promise<void> }[] = []
afterEach(async () => {
  await Promise.all(servers.splice(0).map((server) => server.close()))
})
async function serve(options: OllamaServerOptions = {}) {
  const server = await startOllamaServer(options)
  servers.push(server)
  return { server, api: ollamaHttp(() => server.port) }
}

describe('Ollama über HTTP', () => {
  it('fragt nur Version, Liste und Details ab und lädt dabei kein Modell', async () => {
    const { server, api } = await serve()
    expect(await api.version()).toEqual({ value: '0.40.24' })
    const tags = await api.tags()
    expect(tags).toMatchObject({ value: [{ name: 'gemma3:1b' }, { name: 'llama3.2:1b' }, { name: 'qwen3:1.7b' }] })
    expect(await api.show('qwen3:1.7b')).toEqual({
      value: { capabilities: ['completion', 'tools', 'thinking'], contextLength: 40960 }
    })
    expect(server.requests.map(({ method, path }) => `${method} ${path}`)).toEqual([
      'GET /api/version',
      'GET /api/tags',
      'POST /api/show'
    ])
    expect(server.requests[2]?.body).toEqual({ model: 'qwen3:1.7b' })
  })

  it('meldet ein unbekanntes Modell nach dem HTTP-Status, nicht nach dem Text', async () => {
    const { api } = await serve()
    expect(await api.show('nope:1b')).toEqual({ reason: 'model-missing' })
  })

  it('hält einen fremden Dienst auf dem Port nicht für Ollama', async () => {
    const { api } = await serve({ foreign: true })
    expect(await api.version()).toEqual({ reason: 'invalid-reply' })
    expect(await api.tags()).toEqual({ reason: 'model-missing' })
  })

  it('unterscheidet abgelehnte und abgebrochene Verbindungen', async () => {
    const port = await closedPort()
    expect(await ollamaHttp(() => port).version()).toEqual({ reason: 'server-unreachable' })
    const { api } = await serve({ crashShow: true })
    expect(await api.show('qwen3:1.7b')).toEqual({ reason: 'server-gone' })
  })

  it('bricht auf Wunsch ab, auch vor dem Senden', async () => {
    const { api } = await serve()
    const before = new AbortController()
    before.abort()
    expect(await api.version(before.signal)).toEqual({ reason: 'canceled' })
    const during = new AbortController()
    const reply = api.tags(during.signal)
    during.abort()
    expect(await reply).toEqual({ reason: 'canceled' })
  })

  it('liest den Port bei jedem Aufruf neu', async () => {
    const first = await serve()
    const second = await serve()
    let port = first.server.port
    const api = ollamaHttp(() => port)
    await api.version()
    port = second.server.port
    await api.version()
    expect([first.server.requests.length, second.server.requests.length]).toEqual([1, 1])
  })
})

describe('Fake-Server für den Chat (für ollama-integration/06)', () => {
  async function chat(options: OllamaServerOptions, body: object) {
    const { server } = await serve(options)
    return fetch(`http://127.0.0.1:${server.port}/api/chat`, { method: 'POST', body: JSON.stringify(body) })
  }

  it('spielt den Werkzeugaufruf als NDJSON ab und lehnt Werkzeuge und Denken ohne Fähigkeit ab', async () => {
    const tools = [{ type: 'function', function: { name: 'read_file' } }]
    const reply = await chat({}, { model: 'qwen3:1.7b', tools })
    const lines = (await reply.text()).trim().split('\n')
    expect(lines.map((line) => JSON.parse(line).done)).toEqual([false, true])
    expect((await chat({}, { model: 'gemma3:1b', tools })).status).toBe(400)
    expect((await chat({}, { model: 'gemma3:1b', think: true })).status).toBe(400)
    expect((await chat({}, { model: 'nope:1b' })).status).toBe(404)
  })

  it('bricht den Stream mitten drin ab', async () => {
    const reply = await chat({ crash: true }, { model: 'qwen3:1.7b' })
    await expect(reply.text()).rejects.toThrow()
  })
})
