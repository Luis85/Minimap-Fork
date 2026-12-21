/**
 * Aufzeichnung des heutigen Texts (cli-aufrufe/14): Ollama, eigene Schleife.
 * - Systemprompt aus `systemPrompt` (`adapters/ollama/prompt.ts`), mit festem Arbeitsordner, mit und ohne Werkzeuge,
 *   mit `AGENTS.md` und mit einer über 16 000 Zeichen langen, die heute am Ende abgeschnitten wird.
 * - Der Körper der ersten Anfrage an `/api/chat` (`chatBody` in `chat-wire.ts`, Nachricht des Nutzers aus `userText`
 *   in `conversation.ts`), aufgenommen am Fake-Server wie in `loop.test.ts`. Der Arbeitsordner ist dort ein
 *   temporärer Ordner; er steht in der Aufzeichnung als `<arbeitsordner>`.
 * Die Werkzeuge in der Anfrage kommen aus dem Ersatz des Registers (`tests/fakes/local-tools.ts`), nicht aus dem echten.
 * Bilder und Skills nimmt der Weg nicht (heute `unsupported`), darum ohne Fall dafür.
 */
import { afterEach, expect, it } from 'vitest'
import { parse } from 'valibot'
import { nativeStart } from '@src/shared/sessions/native-provider'
import { systemPrompt } from '@src/main/adapters/ollama/prompt'
import type { AbsolutePath } from '@src/shared/brands'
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
} from '../../adapters/ollama/ollama-harness'
import { expectGolden } from '@tests/unit/shared/prompts/golden'

afterEach(cleanUp)

const cwd = '/projekt' as AbsolutePath
const files = (text?: string) => ({
  readText: async () => (text === undefined ? { reason: 'missing' as const } : { text, version: 'v1' })
})
const tools = ['read_file', 'list_files', 'search', 'write_file', 'edit_file']

it('Systemprompt ohne Werkzeuge und ohne AGENTS.md', async () => {
  expectGolden('ollama/system-ohne-werkzeuge.en.txt', await systemPrompt(files(), { cwd, tools: [], writes: false }))
})

it('Systemprompt nur lesend, mit AGENTS.md', async () => {
  const prompt = await systemPrompt(files('# Regeln\nKurz antworten.\n'), {
    cwd,
    tools: tools.slice(0, 3),
    writes: false
  })
  expectGolden('ollama/system-lesend-agents.en.txt', prompt)
})

it('Systemprompt mit Einzelfreigabe und langer AGENTS.md', async () => {
  const agents = 'Regel. '.repeat(2300) + 'Letzte Regel.'
  expectGolden('ollama/system-schreibend-lang.en.txt', await systemPrompt(files(agents), { cwd, tools, writes: true }))
})

/** Ersetzt den temporären Arbeitsordner in allen Zeichenketten. */
function placeholder(value: unknown, folder: string): unknown {
  if (typeof value === 'string') return value.replaceAll(folder, '<arbeitsordner>')
  if (Array.isArray(value)) return value.map((item) => placeholder(item, folder))
  if (value && typeof value === 'object')
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, placeholder(item, folder)]))
  return value
}

it('Systemprompt mit AGENTS.md genau an der Grenze von 16 000 Zeichen', async () => {
  const agents = 'Regel. '.repeat(2284) + 'Letzte Regel'
  expect(agents).toHaveLength(16_000)
  expectGolden('ollama/system-agents-grenze.en.txt', await systemPrompt(files(agents), { cwd, tools, writes: true }))
})

/** Der Körper der ersten Anfrage an `/api/chat` für einen Start mit Verweisen und ihren Inhalten. */
async function firstChat(
  prompt: string,
  references: unknown[],
  contents: { index: number; text: string }[]
): Promise<unknown> {
  const fake = await server()
  const { data, cwd: folder } = await folders()
  const made = provider(fake.port, data)
  const record = recorder()
  const sessionId = newSession()
  expect(await made.native.open({ sessionId, accountId: local, cwd: folder }, record.emit)).toHaveProperty('value')
  const input = parse(nativeStart, { ...startInput(sessionId, folder, prompt), references, contents })
  expect(await made.native.start(input)).toEqual({ value: true })
  await record.ended(input.runId)
  const [first] = chatBodies(fake.requests)
  return placeholder(first, folder)
}

it('erste Anfrage an /api/chat mit Verweisen als JSON-Zeilen', async () => {
  const body = await firstChat(
    'Wie heißt das Projekt?',
    [
      { kind: 'file', entry: 'README.md' },
      { kind: 'quote', text: 'Zitat aus dem Gespräch' }
    ],
    [{ index: 0, text: '# Projekt\n' }]
  )
  expectGolden('ollama/chat-verweise.en.json', body)
})

it('erste Anfrage mit Zeilen, Prüfzeile und Anhang ohne Bild', async () => {
  const body = await firstChat(
    'Was steht da?',
    [
      { kind: 'lines', entry: 'src/main.ts', from: 2, to: 3 },
      {
        kind: 'review-line',
        sequence: 4,
        entry: 'src/main.ts',
        side: 'diff',
        version: 'v1',
        line: 7,
        text: 'Warum so?'
      },
      { kind: 'attachment', name: 'notizen.txt' }
    ],
    [
      { index: 0, text: 'zwei\ndrei\n' },
      { index: 2, text: 'Notiz' }
    ]
  )
  expectGolden('ollama/chat-zeilen-pruefzeile-anhang.en.json', body)
})
