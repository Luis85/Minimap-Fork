/** Der Kanal-Befehl hält den Vertrag `references/format.md` ein, gemessen an den Beispielen unter `fixtures/session-channel/`. */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  BRANCH,
  SCRIPT,
  closeShop,
  enter,
  git,
  openShop,
  repo,
  roles,
  root,
  run,
  setUp
} from './session-channel.testutil'

vi.setConfig({ testTimeout: 120_000, hookTimeout: 60_000 })

beforeEach(openShop)
afterEach(closeShop)

interface MessageCase {
  fall: string
  id: string
  datei: string
  erwartet: object | 'ohneZeit' | null
}
interface PauseCase {
  fall: string
  datei: string | null
  erwartet: object | null
}
const example = (name: string): unknown =>
  JSON.parse(readFileSync(join(process.cwd(), 'fixtures', 'session-channel', name), 'utf8'))

/** Schreibt am Befehl vorbei in den Kanal, wie es ein fremdes Programm täte. */
function plant(files: Record<string, string>) {
  const cwd = join(root, 'leitung')
  git(cwd, 'config', 'core.autocrlf', 'false')
  git(cwd, 'fetch', '-q', repo, BRANCH)
  git(cwd, 'checkout', '-q', '--detach', 'FETCH_HEAD')
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(join(cwd, 'kanal', path, '..'), { recursive: true })
    writeFileSync(join(cwd, 'kanal', path), text)
  }
  git(cwd, 'add', '-A')
  git(cwd, 'commit', '-q', '-m', 'fremd')
  git(cwd, 'push', '-q', repo, `HEAD:refs/heads/${BRANCH}`)
}
const configOnBranch = () => {
  git(join(root, 'leitung'), 'fetch', '-q', repo, BRANCH)
  return git(join(root, 'leitung'), 'show', 'FETCH_HEAD:kanal/kanal.json')
}
const headOnBranch = () => git(root, 'ls-remote', repo, BRANCH)

describe('Beispiele', () => {
  it('liest gültige, unvollständige und bösartige Nachrichten wie beschrieben', async () => {
    const { faelle } = example('nachrichten.json') as { faelle: MessageCase[] }
    await setUp()
    const one = await enter('codex-1')
    plant(Object.fromEntries(faelle.map(({ id, datei }) => [`nachrichten/${id}.md`, datei])))

    const shown = await one.call('fortschritt', '--json', '--alles')
    expect(shown).toMatchObject({ code: 0, err: '' })
    const { nachrichten, ohneZeit } = JSON.parse(shown.out) as { nachrichten: { id: string }[]; ohneZeit: number }
    for (const { fall, id, erwartet } of faelle) {
      const found = nachrichten.find((message) => message.id === id)
      const wanted = erwartet !== null && typeof erwartet === 'object' ? JSON.stringify(sorted(erwartet)) : undefined
      expect(found && JSON.stringify(sorted(found)), fall).toBe(wanted)
    }
    expect(ohneZeit).toBe(faelle.filter(({ erwartet }) => erwartet === 'ohneZeit').length)

    const read = await one.call('lesen')
    expect(read).toMatchObject({ code: 0, err: '' })
    expect(read.out).toContain('id 11-kennung')
    // Die Lieferung aus den Beispielen hat den Auftrag erledigt; niemand sonst trägt seine Kennung.
    expect(read.out.match(/id 01-auftrag/g)).toHaveLength(1)
    expect(read.out).toContain('Wartet auf deine Antwort: 0')
  })

  it('erkennt eine Pause, auch eine beschädigte', async () => {
    const { pause } = example('pause.json') as { pause: PauseCase[] }
    await setUp()
    const one = await enter('codex-1')
    for (const { fall, datei, erwartet } of pause) {
      if (datei !== null) plant({ 'pause.json': datei })
      const found = JSON.parse((await one.call('fortschritt', '--json')).out) as { pause: object | null }
      if (erwartet) expect(found.pause, fall).toMatchObject(erwartet)
      else expect(found.pause, fall).toBeNull()
    }
  })
})

/** Gleiche Reihenfolge der Felder; als Text verglichen zählt auch ein Feld namens `__proto__`. */
const sorted = (value: object) => Object.entries(value).toSorted(([a], [b]) => (a < b ? -1 : 1))

describe('Nummer des Formats', () => {
  const change = (more: object) =>
    plant({ 'kanal.json': JSON.stringify({ ...(JSON.parse(configOnBranch()) as object), ...more }) })

  it('steht im Kanal; ohne sie gilt das Format von heute, und Erweitern trägt sie nach', async () => {
    await setUp()
    expect(JSON.parse(configOnBranch())).toMatchObject({ format: 1 })
    const one = await enter('codex-1')
    change({ format: undefined })
    expect(JSON.parse(configOnBranch())).not.toHaveProperty('format')
    expect(await one.send('leitung', 'frage', 'Regal')).toMatchObject({ code: 0, err: '' })
    expect((await one.call('lesen')).code).toBe(0)

    const target = ['--repo', repo, '--branch', BRANCH, '--rollen', join(root, 'rollen.json')]
    expect(await run(one.cwd, SCRIPT, 'erweitern', ...target)).toMatchObject({ code: 0 })
    expect(JSON.parse(configOnBranch())).toMatchObject({ format: 1 })
  })

  it.each([2, 'neu', null])('unbekannt (%s): jeder Befehl sagt es, und keiner schreibt', async (format) => {
    await setUp()
    const lead = await enter('leitung')
    change({ format })
    const before = headOnBranch()
    const calls = [
      lead.call('lesen'),
      lead.send('codex-1', 'info', 'Regal'),
      lead.call('stand', '--text', 'Baue.'),
      lead.call('pausieren', '--text', 'Kontingent.'),
      lead.call('fortschritt', '--json'),
      run(lead.cwd, SCRIPT, 'erweitern', '--repo', repo, '--branch', BRANCH, '--rollen', join(root, 'rollen.json'))
    ]
    for (const ran of await Promise.all(calls))
      expect(ran).toMatchObject({ code: 2, out: '', err: expect.stringContaining('kennt nur Format 1') })
    expect(headOnBranch()).toBe(before)
  })

  it('lässt unbekannte Felder in der Rollendatei stehen', async () => {
    await setUp([{ ...roles[0], farbe: 'blau' }, roles[1], roles[2]], { laden: 'Nord' })
    const one = await enter('codex-1')
    expect(JSON.parse((await one.call('rollen')).out)).toMatchObject({
      laden: 'Nord',
      rollen: [{ id: 'leitung', farbe: 'blau' }, {}, {}]
    })
  })
})
