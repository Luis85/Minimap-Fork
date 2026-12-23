import { describe, expect, it } from 'vitest'
import { absolutePath, entryPath } from '@src/shared/brands'
import { INKS, type Board } from '@src/shared/whiteboard/board'
import { createWhiteboardFiles } from '@src/main/whiteboards'
import type { WhiteboardPage } from '@src/shared/whiteboard/saved'
import { memoryFiles } from '../../../fakes/memory-files'

const ROOT = absolutePath('/projekte/nordlicht')
const decoder = new TextDecoder()

const board: Board = {
  strokes: [{ id: 's1', tool: 'pen', points: [1, 2, 30, 40], color: INKS.red }],
  notes: [{ id: 'n1', x: 10, y: 20, text: 'Idee' }]
}
const page: WhiteboardPage = {
  key: '{"kind":"grid"}',
  title: 'Sessions',
  view: { kind: 'kept', view: { kind: 'page', page: { kind: 'grid' } } }
}

function setUp(entries: Record<string, string> = {}) {
  const files = memoryFiles(entries)
  const text = (path: string): string | undefined => {
    const data = files.contents().get(path)
    return data && decoder.decode(data)
  }
  return { files, text, whiteboards: createWhiteboardFiles({ files }) }
}

/** Speichert neu und gibt den Eintrag zurück; ein Grund lässt den Test scheitern. */
async function saved(whiteboards: ReturnType<typeof setUp>['whiteboards'], name = 'Skizze') {
  const file = await whiteboards.save(ROOT, { board, target: { kind: 'new', name } })
  if ('reason' in file) throw new Error(file.reason)
  return file
}

describe('Whiteboard speichern: nichts geht verloren', () => {
  it('legt den fehlenden Ordner an und schreibt die Datei; gelesen ist es dasselbe', async () => {
    const { whiteboards, files } = setUp()
    const file = await saved(whiteboards)
    expect(file).toMatchObject({ path: 'Whiteboards/Skizze.canvas', name: 'Skizze' })
    expect([...files.contents().keys()]).toEqual(['Whiteboards/Skizze.canvas'])
    expect(await whiteboards.open(ROOT, file.path)).toEqual({ file, board })
  })

  it('ein vorhandener Name bleibt unberührt', async () => {
    const { whiteboards, text } = setUp({ 'Whiteboards/Skizze.canvas': 'fremd' })
    expect(await whiteboards.save(ROOT, { board, target: { kind: 'new', name: 'Skizze' } })).toEqual({
      reason: 'exists'
    })
    expect(text('Whiteboards/Skizze.canvas')).toBe('fremd')
  })

  it('eine außen geänderte oder gelöschte Datei wird erst nach der Rückfrage überschrieben', async () => {
    const { whiteboards, files, text } = setUp()
    const file = await saved(whiteboards)
    const target = { kind: 'file', path: file.path, version: file.version } as const
    await files.writeText(ROOT, file.path, 'von außen', 'any')
    expect(await whiteboards.save(ROOT, { board, target })).toEqual({ reason: 'changed' })
    expect(text(file.path)).toBe('von außen')
    await files.remove(ROOT, entryPath('Whiteboards'), { recursive: true })
    expect(await whiteboards.save(ROOT, { board, target })).toEqual({ reason: 'changed' })
    expect(text(file.path)).toBeUndefined()
    expect(await whiteboards.save(ROOT, { board, target: { ...target, version: null } })).toMatchObject({
      path: file.path
    })
    expect(await whiteboards.open(ROOT, file.path)).toMatchObject({ board })
  })

  it('ein gescheitertes Schreiben nennt den Grund, die Datei bleibt', async () => {
    const { files, text } = setUp()
    const file = await saved(createWhiteboardFiles({ files }))
    const before = text(file.path)
    const full = createWhiteboardFiles({
      files: { ...files, update: () => Promise.resolve({ reason: 'no-space' as const }) }
    })
    const target = { kind: 'file', path: file.path, version: file.version } as const
    expect(await full.save(ROOT, { board: { strokes: [], notes: [] }, target })).toEqual({ reason: 'no-space' })
    expect(text(file.path)).toBe(before)
  })

  it('kein Name und kein Pfad führt aus dem Speicherort oder der Umgebung', async () => {
    const { whiteboards, files } = setUp()
    for (const name of ['../oben', 'a/b', 'a\\b', '..', '', ' ', 'C:x', 'con', 'a.'.padEnd(90, 'x')])
      expect(await whiteboards.save(ROOT, { board, target: { kind: 'new', name } }), name).toEqual({
        reason: 'invalid-name'
      })
    for (const path of ['../oben.canvas', '/tmp/x.canvas', 'C:/x.canvas', 'package.json']) {
      const entry = entryPath(path.startsWith('/') ? `/${path}` : path)
      expect(await whiteboards.save(ROOT, { board, target: { kind: 'file', path: entry, version: null } })).toEqual({
        reason: 'outside'
      })
      expect(await whiteboards.open(ROOT, entry)).toEqual({ reason: 'outside' })
    }
    expect(files.contents().size).toBe(0)
  })

  it('liegt am Speicherort eine Datei statt eines Ordners, bleibt sie', async () => {
    const { whiteboards, text } = setUp({ Whiteboards: 'Text' })
    expect(await whiteboards.save(ROOT, { board, target: { kind: 'new', name: 'Skizze' } })).toHaveProperty('reason')
    expect(text('Whiteboards')).toBe('Text')
  })
})

describe('Whiteboards der Seiten', () => {
  it('heißen wie ihre Seite; ist der Name vergeben, zählt er weiter', async () => {
    const { whiteboards, text } = setUp({ 'Whiteboards/Sessions.canvas': 'fremd', 'Whiteboards/Sessions 2.canvas': '' })
    const file = await whiteboards.save(ROOT, { board, target: { kind: 'page', page } })
    expect(file).toMatchObject({ name: 'Sessions 3' })
    expect(text('Whiteboards/Sessions.canvas')).toBe('fremd')
    expect(await whiteboards.list(ROOT)).toEqual({ files: [{ ...file, page }] })
  })

  it('ein Titel mit verbotenen Zeichen ergibt einen Namen, den Windows kennt', async () => {
    const { whiteboards } = setUp()
    const target = { kind: 'page', page: { key: 'k', title: '../a: "b"?.' } } as const
    expect(await whiteboards.save(ROOT, { board, target })).toMatchObject({ path: 'Whiteboards/a b.canvas' })
  })
})

describe('Whiteboards auflisten', () => {
  it('Unlesbares, Fremdes und andere Dateien stören nicht; ohne Ordner ist die Liste leer', async () => {
    const { whiteboards, files } = setUp()
    expect(await whiteboards.list(ROOT)).toEqual({ files: [] })
    const file = await saved(whiteboards)
    const others = {
      'kaputt.canvas': '{',
      'fremd.canvas': '{"nodes":[],"edges":[]}',
      'liste.canvas': '[]',
      'neuer.canvas': '{"metadata":{"minimap":{"version":2,"strokes":[]}}}',
      'notiz.md': '# Notiz'
    }
    for (const [name, content] of Object.entries(others))
      await files.writeText(ROOT, entryPath('Whiteboards', name), content, 'any')
    expect(await whiteboards.list(ROOT)).toEqual({ files: [file] })
    expect(await whiteboards.open(ROOT, 'Whiteboards/fremd.canvas')).toEqual({ reason: 'not-a-whiteboard' })
    expect(await whiteboards.open(ROOT, 'Whiteboards/neuer.canvas')).toEqual({ reason: 'newer-version' })
  })
})

describe('Speicherort der Whiteboards (app-whiteboards/07)', () => {
  const at = (folder: string) => `---\nversion: 1\nwhiteboards: ${folder}\n---\n`

  it('steht in ENVIRONMENT.md und gilt beim nächsten Speichern und Auflisten; ein neuer verschiebt und löscht nichts', async () => {
    const { whiteboards, files, text } = setUp({ 'ENVIRONMENT.md': at('docs/Skizzen') })
    const first = await saved(whiteboards)
    expect(first.path).toBe('docs/Skizzen/Skizze.canvas')
    const before = text(first.path)
    await files.writeText(ROOT, entryPath('ENVIRONMENT.md'), at('Neu/'), 'any')
    expect(await whiteboards.list(ROOT)).toEqual({ files: [] })
    const second = await saved(whiteboards)
    expect(second.path).toBe('Neu/Skizze.canvas')
    expect(await whiteboards.list(ROOT)).toEqual({ files: [second] })
    expect(text(first.path)).toBe(before)
    // Ein schon geöffnetes schreibt weiter in seine Datei.
    const target = { kind: 'file', path: first.path, version: first.version } as const
    expect(await whiteboards.save(ROOT, { board: { ...board, notes: [] }, target })).toMatchObject({ path: first.path })
  })

  it('ohne Datei, ohne Feld oder mit einem ungültigen gilt „Whiteboards“; nichts landet außerhalb', async () => {
    const heads = [
      '---\nversion: 1\n---\n',
      at('../draußen'),
      at('/etc'),
      at('C:/x'),
      at('[a]'),
      '---\n: kaputt [\n---\n'
    ]
    for (const head of heads) {
      const { whiteboards } = setUp({ 'ENVIRONMENT.md': head })
      expect((await saved(whiteboards)).path).toBe('Whiteboards/Skizze.canvas')
    }
  })
})
