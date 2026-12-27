/**
 * Tickets anlegen über Fenster und CLI (workflow-board/72): ein Bug mit Bildern, ein Ticket ohne Feature, je Grund die
 * Antwort beider. Dazu gleichzeitige Schreiber aus Fenster, CLI und Import und ein Schreiben, das mittendrin scheitert.
 */
import { describe, expect, it } from 'vitest'
import type { EnvironmentFiles } from '@src/main/ports/environment-files'
import { MAX_TICKET_IMAGE_BYTES } from '@src/shared/workflow/model'
import { boardWriters } from '@tests/support/board-writers'

const TICKET = '.scratch/alpha/issues/01-a.md'
const TEXT = '# 01: A\n\n**Status:** ready-for-agent\n\n## Abnahmekriterien\n\n- [ ] a\n- [ ] b\n'
const FILES = { '.scratch/alpha/spec.md': '# Alpha\n', [TICKET]: TEXT }
const LOOSE = '---\ntitle: "Lose"\nimported_bucket: "without-feature"\n---\n\n# Lose\n'
const png = (last: number) =>
  new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, last]) as Uint8Array<ArrayBuffer>
const base64 = (bytes: Uint8Array) => Buffer.from(bytes).toString('base64')
const NEW = { feature: 'alpha', title: 'Größe & Maß', type: 'task', description: 'Etwas.' }
const BUG = {
  ...{ feature: 'alpha', title: 'Leer', type: 'bug', description: 'Die Liste ist leer' },
  bug: { actual: 'Die Liste ist leer', expected: 'Einträge', steps: '1. Öffnen' }
}
const FEATURE = '.scratch/ohne-feature'

describe('ein Bug mit Bildern', () => {
  it('ergibt über Fenster und CLI dieselben Dateien', async () => {
    const [byWindow, byCli] = [await boardWriters(FILES), await boardWriters(FILES)]
    const type = 'image/png' as const
    const pictures = [png(1), png(2)]
    const path = '.scratch/alpha/issues/02-leer.md'
    expect(await byWindow.create({ ...BUG, images: pictures.map((data) => ({ type, data })) })).toEqual({
      ...{ kind: 'created', path }
    })
    const images = pictures.map((data) => ({ type, data: base64(data) }))
    expect(await byCli.cli('board.create-ticket', { ...BUG, images })).toEqual({
      ...{ ticket: path, feature: 'alpha', number: '02', worktreesKnown: false },
      revision: byWindow.revision(path)
    })
    expect(byCli.contents()).toEqual(byWindow.contents())
    expect(byCli.contents()['.scratch/alpha/issues/assets/02-leer-2.png']).toBe(base64(pictures[1]!))
    expect(byCli.text(path)).toContain('assets/02-leer-1.png')
  })

  it('Bilder ohne Bug und ein falscher Typ sind image-invalid, und nichts entsteht', async () => {
    const image = { type: 'image/png', data: base64(png(1)) } as const
    for (const input of [
      { ...NEW, images: [image] },
      { ...BUG, images: [{ ...image, type: 'image/gif' as const }] }
    ]) {
      const world = await boardWriters(FILES)
      const before = world.contents()
      expect(await world.cli('board.create-ticket', input)).toEqual({ reason: 'image-invalid' })
      const images = input.images.map(({ type }) => ({ type, data: png(1) }))
      expect(await world.create({ ...input, images })).toEqual({ kind: 'invalid', reason: 'image' })
      expect(world.contents()).toEqual(before)
    }
  })

  it('das Fenster schickt weiter fünf Bilder von je 10 MiB', { timeout: 30_000 }, async () => {
    const world = await boardWriters(FILES)
    const data = new Uint8Array(MAX_TICKET_IMAGE_BYTES)
    data.set(png(1))
    const images = Array.from({ length: 5 }, () => ({ type: 'image/png' as const, data }))
    expect(await world.create({ ...BUG, images })).toMatchObject({ kind: 'created' })
    expect(Object.keys(world.contents()).filter((path) => path.includes('/assets/'))).toHaveLength(5)
  })
})

describe('ohne Feature', () => {
  const LOOSE_NEW = { ...NEW, feature: null }

  it('entsteht „Ohne Feature“ mit dem ersten Ticket, über Fenster und CLI gleich, und board.show nennt es', async () => {
    const [byWindow, byCli] = [await boardWriters(FILES), await boardWriters(FILES)]
    const path = `${FEATURE}/issues/01-groesse-mass.md`
    expect(await byWindow.create(LOOSE_NEW)).toEqual({ kind: 'created', path })
    expect(await byCli.cli('board.create-ticket', LOOSE_NEW)).toMatchObject({
      ...{ ticket: path, feature: 'ohne-feature', number: '01' }
    })
    expect(byCli.contents()).toEqual(byWindow.contents())
    const shown = (await byCli.cli('board.show', {})) as { features: { id: string; withoutFeature?: true }[] }
    expect(shown.features.map(({ id, withoutFeature }) => [id, withoutFeature])).toEqual([
      ['alpha', undefined],
      ['ohne-feature', true]
    ])
  })

  it('gibt es das Feature schon, gleich unter welchem Namen, kommt es dorthin', async () => {
    const files = { ...FILES, '.scratch/lose/spec.md': LOOSE }
    const [byWindow, byCli] = [await boardWriters(files), await boardWriters(files)]
    await byWindow.create(LOOSE_NEW)
    expect(await byCli.cli('board.create-ticket', LOOSE_NEW)).toMatchObject({ feature: 'lose', number: '01' })
    expect(byCli.contents()).toEqual(byWindow.contents())
    expect(Object.keys(byCli.contents()).some((path) => path.startsWith(FEATURE))).toBe(false)
  })

  it('jeder Grund heißt über beide wie bei einem Feature mit Namen', async () => {
    const sunset = { '.scratch/lose/spec.md': LOOSE.replace('title:', 'status: sunset\ntitle:') }
    const cases = [
      [{ ...FILES, ...sunset }, 'feature-sunset', 'sunset'],
      [{ 'README.md': 'leer' }, 'board-unavailable', 'root']
    ] as const
    for (const [files, reason, word] of cases) {
      const world = await boardWriters(files)
      const before = world.contents()
      expect(await world.cli('board.create-ticket', LOOSE_NEW)).toEqual({ reason })
      expect(await world.create(LOOSE_NEW)).toEqual({ kind: 'invalid', reason: word })
      expect(world.contents()).toEqual(before)
    }
    const { feature: _feature, ...without } = NEW
    const world = await boardWriters(FILES)
    expect(await world.cli('board.create-ticket', without)).toEqual({ reason: 'invalid-input' })
  })
})

describe('zugleich', () => {
  it('Fenster, CLI und Import legen nur einen Ordner „Ohne Feature“ an und verlieren kein Ticket', async () => {
    const source = Object.fromEntries(
      [1, 2, 3].map((n) => [`/quelle/${n}.md`, `---\ntype: Story\ntitle: "Import ${n}"\n---\n\nText\n`])
    )
    const world = await boardWriters(FILES, { source })
    const loose = (title: string) => ({ ...NEW, feature: null, title })
    const [ran, ...made] = await Promise.all([
      world.import(),
      ...['F1', 'F2', 'F3'].map((title) => world.create(loose(title))),
      ...['C1', 'C2', 'C3'].map((title) => world.cli('board.create-ticket', loose(title)))
    ])
    expect(ran).toMatchObject({ result: { failed: [] } })
    for (const one of made) expect(one).not.toHaveProperty('reason')
    const paths = Object.keys(world.contents()).filter((path) => !path.startsWith('.scratch/alpha/'))
    expect(paths.filter((path) => path.endsWith('/spec.md'))).toEqual([`${FEATURE}/spec.md`])
    const names = paths.flatMap((path) => (path.includes('/issues/') ? [path.split('/').at(-1)!] : []))
    expect(names.map((name) => name.slice(0, 2)).toSorted()).toEqual([
      '01',
      '02',
      '03',
      '04',
      '05',
      '06',
      '07',
      '08',
      '09'
    ])
    expect(names.map((name) => name.slice(3, -3)).toSorted()).toEqual([
      ...['c1', 'c2', 'c3', 'f1', 'f2', 'f3', 'import-1', 'import-2', 'import-3']
    ])
  })

  it('Fenster und CLI ändern dieselbe Datei: Wer zu spät kommt, erfährt den neuen Stand, beide Änderungen bleiben', async () => {
    const world = await boardWriters(FILES)
    const revision = world.revision(TICKET)
    const tick = { ticket: TICKET, index: 1, label: 'b', checked: true }
    const change = { kind: 'criterion', index: 0, label: 'a', checked: true } as const
    const [shown, told] = await Promise.all([
      world.update(TICKET, revision, change),
      world.cli('board.check-criterion', { ...tick, revision })
    ])
    const refused = [shown.kind === 'changed', (told as { reason?: string }).reason === 'revision-changed']
    expect(refused.filter(Boolean)).toHaveLength(1)
    if (shown.kind === 'changed') await world.update(TICKET, shown.ticket!.hash, change)
    else await world.cli('board.check-criterion', { ...tick, revision: world.revision(TICKET) })
    expect(world.text(TICKET)).toBe(TEXT.replaceAll('[ ]', '[x]'))
  })
})

describe('scheitert das Schreiben mittendrin', () => {
  /** Ab der `after`-ten neuen Datei ist kein Platz mehr. */
  const fullAfter =
    (after: number) =>
    (files: EnvironmentFiles): EnvironmentFiles => {
      let made = 0
      return {
        ...files,
        createExclusive: async (...given) =>
          made++ < after ? files.createExclusive(...given) : { reason: 'no-space' as const }
      }
    }

  it('beim zweiten Bild oder beim Ticket selbst: Kein Bild bleibt, und beide nennen Datei und Grund', async () => {
    const pictures = [png(1), png(2)]
    for (const after of [1, 2]) {
      const [byWindow, byCli] = [
        await boardWriters(FILES, { wrap: fullAfter(after) }),
        await boardWriters(FILES, { wrap: fullAfter(after) })
      ]
      const before = byCli.contents()
      const entry = `.scratch/alpha/issues/${after === 1 ? 'assets/02-leer-2.png' : '02-leer.md'}`
      const images = pictures.map((data) => ({ type: 'image/png' as const, data }))
      expect(await byWindow.create({ ...BUG, images })).toEqual({
        ...{ kind: 'failed', reason: 'no-space', entry, created: ['.scratch/alpha/issues/assets'] }
      })
      const sent = images.map(({ type, data }) => ({ type, data: base64(data) }))
      expect(await byCli.cliRefusal('board.create-ticket', { ...BUG, images: sent })).toEqual({
        reason: 'write-failed',
        detail: { file: { reason: 'no-space', entry, left: ['.scratch/alpha/issues/assets'] } }
      })
      expect(byWindow.contents()).toEqual(before)
      expect(byCli.contents()).toEqual(before)
    }
  })

  it('beim Anlegen von „Ohne Feature“: Der Ordner ohne spec.md bleibt nicht stehen', async () => {
    const world = await boardWriters(FILES, { wrap: fullAfter(0) })
    const before = world.contents()
    expect(await world.cli('board.create-ticket', { ...NEW, feature: null })).toEqual({ reason: 'write-failed' })
    expect(world.contents()).toEqual(before)
    expect(await world.cli('board.show', {})).toMatchObject({ features: [{ id: 'alpha' }] })
  })

  it('beim Ändern bleibt die Datei, wie sie ist, und das Fenster nennt Datei und Grund wie vorher', async () => {
    const wrap = (files: EnvironmentFiles): EnvironmentFiles => ({
      ...files,
      // Der neue Text ist schon berechnet, wenn der Platz ausgeht.
      update: async (...[environment, entry, change]) => {
        const read = await files.readText(environment, entry)
        if ('text' in read) await change(read.text, read.version)
        return { reason: 'no-space' }
      }
    })
    const world = await boardWriters(FILES, { wrap })
    const revision = world.revision(TICKET)
    const input = { ticket: TICKET, revision, label: 'c' }
    expect(await world.cli('board.add-criterion', input)).toEqual({ reason: 'write-failed' })
    expect(await world.update(TICKET, revision, { kind: 'addCriterion', label: 'c' })).toEqual({
      ...{ kind: 'failed', reason: 'no-space', entry: TICKET }
    })
    expect(world.text(TICKET)).toBe(TEXT)
  })
})
