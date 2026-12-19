/**
 * Ein Ollama-Ersatz als echter HTTP-Server auf `127.0.0.1` (G24): spielt die bereinigten Aufzeichnungen aus
 * `fixtures/ollama/` Byte für Byte ab, damit der Adapter gegen echte Antworten prüft. Einstellbar: keine Modelle,
 * nur Modelle ohne Werkzeuge, ein fremder Dienst und ein Abbruch mitten im Stream. „Läuft nicht“ ist `closedPort()`.
 */
import { readFileSync } from 'node:fs'
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http'
import type { AddressInfo } from 'node:net'
import { resolve } from 'node:path'

const folder = resolve(import.meta.dirname, '../../fixtures/ollama')
export const ollamaFixture = (name: string) => readFileSync(resolve(folder, name), 'utf8')

export interface OllamaServerOptions {
  /** `all`: die drei aufgezeichneten Modelle; `no-tools`: nur `gemma3:1b`; `none`: keine. */
  models?: 'all' | 'no-tools' | 'none'
  /** Antwortet wie ein fremder Dienst auf dem Port: HTTP 200 ohne `version`. */
  foreign?: boolean
  /** Bricht `/api/chat` nach den ersten Zeilen ab, wie bei Speichermangel (Befund §4). */
  crash?: boolean
  /** Bricht `/api/show` mit einem Verbindungsabbruch ab. */
  crashShow?: boolean
}

interface Seen {
  method: string
  path: string
  body: unknown
}

const showFiles: Record<string, string> = {
  'qwen3:1.7b': 'show-qwen3_1.7b.json',
  'llama3.2:1b': 'show-llama3.2_1b.json',
  'gemma3:1b': 'show-gemma3_1b.json'
}

function tagsFor(models: NonNullable<OllamaServerOptions['models']>): string {
  if (models === 'all') return ollamaFixture('tags.json')
  const all = JSON.parse(ollamaFixture('tags.json')) as { models: { name: string }[] }
  return JSON.stringify({ models: models === 'none' ? [] : all.models.filter((item) => item.name === 'gemma3:1b') })
}

function send(response: ServerResponse, status: number, body: string, type = 'application/json; charset=utf-8') {
  response.writeHead(status, { 'content-type': type })
  response.end(body)
}

function capabilitiesOf(model: string): string[] {
  const file = showFiles[model]
  return file ? (JSON.parse(ollamaFixture(file)) as { capabilities: string[] }).capabilities : []
}

// Wie Ollama: Werkzeuge oder Denken ohne die Fähigkeit lehnt der Server mit 400 ab, ein unbekanntes Modell mit 404.
function refusal(request: Record<string, unknown>): [number, string] | undefined {
  const model = String(request['model'])
  if (!showFiles[model]) return [404, 'error-model-missing.json']
  const capabilities = capabilitiesOf(model)
  if (request['tools'] && !capabilities.includes('tools')) return [400, 'error-no-tools.json']
  if (request['think'] === true && !capabilities.includes('thinking')) return [400, 'error-no-thinking.json']
}

function streamFile(request: Record<string, unknown>): string {
  if (request['think'] === true) return ollamaFixture('think.ndjson')
  if (request['tools']) return ollamaFixture('chat-tool.ndjson')
  return JSON.stringify(JSON.parse(ollamaFixture('roundtrip.json'))) + '\n'
}

function chat(response: ServerResponse, request: Record<string, unknown>, options: OllamaServerOptions) {
  const refused = refusal(request)
  if (refused) return send(response, refused[0], ollamaFixture(refused[1]))
  response.writeHead(200, { 'content-type': 'application/x-ndjson' })
  if (!options.crash) return response.end(streamFile(request))
  response.write(ollamaFixture('abort.ndjson'), () => response.socket?.destroy())
}

function show(response: ServerResponse, request: Record<string, unknown>, options: OllamaServerOptions) {
  if (options.crashShow) return response.socket?.destroy()
  const file = showFiles[String(request['model'])]
  if (!file) return send(response, 404, ollamaFixture('error-model-missing.json'))
  send(response, 200, ollamaFixture(file))
}

type Handler = (response: ServerResponse, request: Record<string, unknown>, options: OllamaServerOptions) => void
const routes: Record<string, Handler> = {
  'GET /api/version': (response, _, options) =>
    send(response, 200, options.foreign ? '{"status":"ok"}' : ollamaFixture('version.json')),
  'GET /api/tags': (response, _, options) => send(response, 200, tagsFor(options.models ?? 'all')),
  'POST /api/show': show,
  'POST /api/chat': chat
}

function route(seen: Seen, response: ServerResponse, options: OllamaServerOptions) {
  const key = `${seen.method} ${seen.path}`
  const handler = options.foreign && key !== 'GET /api/version' ? undefined : routes[key]
  if (!handler) return send(response, 404, '404 page not found', 'text/plain')
  handler(response, (seen.body ?? {}) as Record<string, unknown>, options)
}

function readBody(request: IncomingMessage): Promise<unknown> {
  return new Promise((done) => {
    let text = ''
    request.setEncoding('utf8')
    request.on('data', (part: string) => (text += part))
    request.once('end', () => {
      try {
        done(text ? JSON.parse(text) : undefined)
      } catch {
        done(undefined)
      }
    })
  })
}

export async function startOllamaServer(options: OllamaServerOptions = {}) {
  const requests: Seen[] = []
  const server = createServer((request, response) => {
    void readBody(request).then((body) => {
      const seen = { method: request.method ?? '', path: request.url ?? '', body }
      requests.push(seen)
      route(seen, response, options)
    })
  })
  await new Promise<void>((done) => server.listen(0, '127.0.0.1', done))
  const { port } = server.address() as AddressInfo
  return {
    port,
    requests,
    close: () =>
      new Promise<void>((done) => {
        server.closeAllConnections()
        server.close(() => done())
      })
  }
}

/** Ein Port, auf dem gerade niemand hört: so sieht „installiert, läuft nicht“ von außen aus. */
export async function closedPort(): Promise<number> {
  const server = await startOllamaServer()
  await server.close()
  return server.port
}
