/**
 * Ein fremder YAML-Kopf hält den Hauptprozess auch beim Schreiben nicht an: `DESIGN.md` und `ENVIRONMENT.md`
 * (reliability/17), Rückmeldungen (design-studio/41) und Unterhaltungen (agent-inbox/66), mit den Dateien aus den
 * Schritten der Tickets und mit teuren Formen, bei den letzten beiden bis zur Grenze des Lesens. Gemessen in Rechenzeit.
 */
import { describe, expect, it } from 'vitest'
import { createInboxThreadWriter } from '@src/main/agent-inbox/thread-writer'
import { importDesignSystem } from '@src/main/studio/design-systems-create'
import { changeNote } from '@src/main/studio/note-write'
import { absolutePath } from '@src/shared/brands'
import { withFields } from '@src/shared/environment-file/edit'
import { EMPTY_FIELDS } from '@src/shared/environment-file/model'
import { splitHead } from '@src/shared/frontmatter'
import { readYamlHead } from '@src/shared/yaml-head'
import { memoryFiles } from '@tests/fakes/memory-files'

/** So lange darf ein Schreiben rechnen, in Millisekunden. */
const ALLOWED = 500
const root = absolutePath('/test')

/** Der Text nach dem Schreiben, sonst der Grund. */
type Outcome = { text: string } | { reason: string }
interface Writer {
  /** Eine gültige Datei mit den fremden Zeilen im Kopf. */
  file: (foreign: string) => string
  /** Die Änderung, die ein Klick auslöst. */
  write: (source: string) => Promise<Outcome>
  /** So viele Zeichen fremdes Feld nimmt der Test, bei `ENVIRONMENT.md` und Unterhaltung bis an die Grenze des Lesens. */
  size: number
  /** Genau das ändert sie; das Übrige bleibt Zeichen für Zeichen. */
  change: readonly [string, string]
}

async function saved(files: ReturnType<typeof memoryFiles>, path: string, result: object): Promise<Outcome> {
  const reason = 'reason' in result ? String(result.reason) : undefined
  const text = new TextDecoder().decode(files.contents().get(path))
  return reason === undefined ? { text } : { reason }
}

const version = async (files: ReturnType<typeof memoryFiles>, path: string): Promise<string> => {
  const read = await files.readText(root, path as never)
  if ('reason' in read) throw new Error(read.reason)
  return read.version
}

const noteId = 'an-01m9k00000000000aa'
const notePath = `.minimap/studio/notes/${noteId}.md`
const threadId = 'ce5e6404-bd3a-49fd-ae35-140fc9919d6c'
const threadPath = `.minimap/chats/${threadId}/thread.md`

const WRITERS: Record<string, Writer> = {
  'DESIGN.md importieren': {
    file: (foreign) => `---\n${foreign}\n---\nText\n`,
    write: async (source) => {
      const files = memoryFiles({})
      const system = { id: 'ds-01m9ka00000000000a', record: 'pr-01m9ka00000000000a', name: 'Kopie' }
      const created = { ...system, createdAt: '2026-12-25T09:00:00.000Z' }
      const result = await importDesignSystem(files, root, created, source)
      return saved(files, `.minimap/studio/design-systems/${system.id}/DESIGN.md`, result)
    },
    change: ['\n---\nText', '\nname: Kopie\n---\nText'],
    size: 60_000
  },
  'ENVIRONMENT.md speichern': {
    file: (foreign) => `---\nversion: 1\nname: A\n${foreign}\n---\n`,
    write: (source) => {
      const text = withFields(source, { ...EMPTY_FIELDS, name: 'B' })
      return Promise.resolve(text === undefined ? { reason: 'invalid-head' } : { text })
    },
    change: ['name: A', 'name: B'],
    size: 32_700
  },
  'Rückmeldung erledigen': {
    file: (foreign) =>
      [
        ...['---', 'schema_version: 1', `id: ${noteId}`, 'prototype: pr-01m9fh5nt0garhjtdh'],
        ...['created_at: 2026-12-12T09:00:00.000Z', 'route: /kunden', 'viewport: {width: 1440, height: 900}'],
        ...[
          'area: {x: 0, y: 10, width: 100, height: 50}',
          foreign,
          'revision: 1',
          'review: open',
          '---',
          '',
          'Enger.',
          ''
        ]
      ].join('\n'),
    write: async (source) => {
      const files = memoryFiles({ [notePath]: source })
      const result = await changeNote(files, root, noteId, await version(files, notePath), { review: 'resolved' })
      return saved(files, notePath, result)
    },
    change: ['revision: 1\nreview: open', 'revision: 2\nreview: resolved'],
    size: 60_000
  },
  'Unterhaltung umbenennen': {
    file: (foreign) =>
      [
        ...['---', 'schema_version: 1', `id: ${threadId}`, foreign, 'title: Alt', 'lifecycle: open'],
        ...[
          'created_by: human:owner',
          "participants: ['human:owner']",
          'created_at: 2026-12-12T09:00:00.000Z',
          '---',
          ''
        ]
      ].join('\n'),
    write: async (source) => {
      const files = memoryFiles({ [threadPath]: source })
      const change = { kind: 'rename', title: 'Neu' } as const
      return saved(files, threadPath, await createInboxThreadWriter(files).change(root, { threadId, change }))
    },
    change: ['title: Alt', 'title: Neu'],
    size: 65_300
  }
}

const filled = (unit: string, length: number): string => unit.repeat(Math.floor(length / unit.length))
const deep = (open: string, close: string, levels: number, inner: string): string =>
  `fremd: ${open.repeat(levels)}${inner}${close.repeat(levels)}`

/** Je Form ein fremdes Feld aus höchstens `length` Zeichen, das jeder der Leser annimmt. */
const FORMS: Record<string, (length: number) => string> = {
  'tiefe Listen mit Kommentarzeilen': (length) =>
    deep('[', ']', 500, filled(`${' #\n'.repeat(300)} 1,`, length - 1010)),
  'tiefe Abschnitte mit Leerzeilen': (length) =>
    deep('{a: ', '}', 300, `[${filled(`${'\n'.repeat(900)} b,`, length - 1520)}]`),
  'viele tiefe Listen': (length) => `fremd: [${filled(`${'['.repeat(500)}a #c\n ${']'.repeat(500)},`, length - 10)}]`,
  'gefalteter Text': (length) => `fremd: >\n  a\n${filled('   \n', length - 30)}   b\n  c`,
  'viele Werte': (length) => `fremd: [${filled('1,', length - 10)}]`,
  'viele Schlüssel': (length) => {
    const lines: string[] = []
    for (let left = length; left > 12; left -= lines.at(-1)!.length + 1) lines.push(`k${lines.length}: 1`)
    return lines.join('\n')
  }
}

/** Die Rechenzeit dieses Threads für `work`, das beste von drei Malen: Neben anderen Testläufen rechnet er langsamer. */
async function measured<T>(work: () => T | Promise<T>): Promise<{ ms: number; result: T }> {
  const runs: { ms: number; result: T }[] = []
  for (let run = 0; run < 3; run++) {
    const start = process.threadCpuUsage()
    const result = await work()
    const { user, system } = process.threadCpuUsage(start)
    runs.push({ ms: (user + system) / 1000, result })
  }
  return runs.toSorted((a, b) => a.ms - b.ms)[0]!
}

describe.each(Object.entries(WRITERS))('%s neben einem teuren fremden Feld', (_, writer) => {
  it.each([10_000, 18_000])('die Datei aus den Schritten mit %d Kommentarzeilen: sofort ein Grund', async (lines) => {
    const source = writer.file(deep('[', ']', 500, `${' #\n'.repeat(lines)}1`))
    const { ms, result } = await measured(() => writer.write(source))
    expect(ms).toBeLessThan(ALLOWED)
    expect(result).toHaveProperty('reason')
  })

  it.each(Object.entries(FORMS))(
    '%s',
    async (_name, form) => {
      const source = writer.file(form(writer.size))
      const reading = await measured(() => readYamlHead(splitHead(source)!.yaml))
      expect(reading.result).toBeDefined()
      const { ms, result } = await measured(() => writer.write(source))
      // Nicht den ganzen Text vergleichen: Die Meldung wäre lang.
      expect('text' in result && result.text === source.replace(...writer.change)).toBe(true)
      // Ein Schreiben liest zwei- bis dreimal; auf einem langsamen Rechner dauert schon das Lesen länger.
      expect(ms).toBeLessThan(Math.max(ALLOWED, 5 * reading.ms))
    },
    120_000
  )
})
