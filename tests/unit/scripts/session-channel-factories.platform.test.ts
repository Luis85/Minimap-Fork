/** Übergabe, Anspruch, Frage und Meldung zwischen Factories, nur mit Git und dem Kanal-Befehl (`references/factories.md`). */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { closeShop, enter, git, idOf, openShop, run, setUp } from './session-channel.testutil'

vi.setConfig({ testTimeout: 120_000, hookTimeout: 60_000 })

beforeEach(openShop)
afterEach(closeShop)

const text = readFileSync(
  join(process.cwd(), '.claude', 'skills', 'session-channel', 'references', 'factories.md'),
  'utf8'
)
/** Der erste Codeblock dieser Sprache in der Anleitung, damit sie nicht an der Wirklichkeit vorbei erzählt. */
const block = (language: string) => new RegExp(`\`\`\`${language}\\n([\\s\\S]*?)\`\`\``).exec(text)?.[1] ?? ''
const team = JSON.parse(block('json')) as { rollen: object[]; dokumente: object[] }
// Die Leitung heißt in den Testhelfern `leitung`.
const rollen = [{ ...team.rollen[0], id: 'leitung' }, team.rollen[1], team.rollen[2]]
const dokumente = team.dokumente.map((one) => ({
  ...one,
  ...('name' in one && one.name === 'AUFTRAGSLISTE.md' && { besitzer: 'leitung' })
}))

const question = 'Arbeit: Pull Request 12\nEmpfehlung: 80 mm.\nWartet: nur der Druck.'

async function openTeam() {
  expect(await setUp(rollen, { dokumente })).toMatchObject({ code: 0, err: '' })
  return { main: await enter('leitung'), a: await enter('factory-a'), b: await enter('factory-b') }
}

describe('Anspruch', () => {
  /** Die Schritte aus der Anleitung, ohne Shell. */
  function claim(cwd: string, role: string, base: string) {
    const own = git(cwd, 'commit-tree', `${base}^{tree}`, '-p', base, '-m', `Anspruch: ${role}`)
    try {
      git(cwd, 'push', 'origin', `${own}:refs/heads/anspruch/pr-12`)
      return true
    } catch {
      return false
    }
  }

  it('bekommt genau eine von zwei Factories, und der Branch nennt sie', async () => {
    const { a, b } = await openTeam()
    const base = git(a.cwd, 'rev-parse', 'origin/main')
    expect(text).toContain('git commit-tree "$BASIS^{tree}" -p "$BASIS" -m "Anspruch: $ICH"')
    expect([claim(a.cwd, 'factory-a', base), claim(b.cwd, 'factory-b', base)]).toEqual([true, false])
    git(b.cwd, 'fetch', '-q', 'origin', 'anspruch/pr-12')
    expect(git(b.cwd, 'show', '-s', '--format=%s', 'FETCH_HEAD')).toBe('Anspruch: factory-a')
  })
})

describe('Ablauf', () => {
  it('geht von der Übergabe bis zur Meldung, und jede Antwort kommt einmal an', async () => {
    const { main, a, b } = await openTeam()
    const list = ['--name', 'AUFTRAGSLISTE.md']
    expect(await main.call('dokument', ...list, '--text', '| Pull Request 12 |')).toMatchObject({ code: 0 })
    await main.send('alle', 'info', 'Neu auf dem Stapel')
    const woken = await a.call('warten', '--alles', '--minuten', '1', '--takt', '0')
    expect(woken).toMatchObject({ code: 0, out: expect.stringContaining('Neu auf dem Stapel') })

    const asked = await a.call('senden', '--an', 'leitung', '--art', 'frage', '--betreff', 'Breite', '--text', question)
    const id = idOf(asked.out)
    expect((await main.call('lesen')).out).toContain('│ Empfehlung: 80 mm.')
    expect(await main.send('factory-a', 'antwort', 'Breite', '--zu', id)).toMatchObject({ code: 0 })
    expect((await a.call('lesen')).out).toContain('Neu für factory-a: 1')
    expect((await a.call('lesen')).out).toContain('Neu für factory-a: 0')
    expect((await main.call('lesen')).out).toContain('Wartet auf deine Antwort: 0')
    expect((await b.call('lesen')).out).not.toContain('Breite')

    expect(await a.send('leitung', 'lieferung', 'PR 12 fertig')).toMatchObject({ code: 0 })
    expect((await main.call('lesen')).out).toContain('PR 12 fertig')
  })
})

describe('Frage einer Factory', () => {
  it('nennt Arbeit, Empfehlung und was wartet; andere Arten und Rollen bleiben frei', async () => {
    const { main, a } = await openTeam()
    const ask = (body: string) =>
      a.call('senden', '--an', 'leitung', '--art', 'frage', '--betreff', 'Breite', '--text', body)
    expect(await ask('Wie breit?')).toMatchObject({ code: 2, err: expect.stringMatching(/„Arbeit: …“.*„Wartet: …“/) })
    const partly = await ask(question.replace('80 mm.', ''))
    expect(partly).toMatchObject({ code: 2, err: expect.stringContaining('„Empfehlung: …“') })
    expect(partly.err).not.toContain('Arbeit: …')
    expect(await ask(question)).toMatchObject({ code: 0, err: '' })
    expect(await a.send('leitung', 'info', 'Regal')).toMatchObject({ code: 0 })
    expect(await main.send('factory-a', 'frage', 'Regal')).toMatchObject({ code: 0 })
  })
})

describe('Journal und Privates', () => {
  it('schreibt nur die eigene Factory, lesen können es alle', async () => {
    const { a, b } = await openTeam()
    const journal = ['--name', 'JOURNAL-FACTORY-A.md']
    const entry = ['--anhaengen', '--text', '01.01.: PR 12 begonnen.']
    expect(await a.call('dokument', ...journal, ...entry)).toMatchObject({ code: 0, err: '' })
    expect(await b.call('dokument', ...journal, ...entry)).toMatchObject({ code: 2, out: '' })
    const shown = await run(
      b.cwd,
      join(git(b.cwd, 'rev-parse', '--absolute-git-dir'), 'kanal.mjs'),
      'dokument',
      ...journal
    )
    expect(shown).toMatchObject({ code: 0, out: expect.stringContaining('│ 01.01.: PR 12 begonnen.') })
  })

  it.each([
    ['Zugangsdaten', `ghp_${'x'.repeat(24)}`, 2],
    ['eine E-Mail-Adresse', 'kim@example.com', 2],
    ['einen Pfad unter macOS', '/Users/kim/kasse', 2],
    ['einen Pfad unter Linux', 'liegt in /home/kim/kasse', 2],
    ['den Pfad einer Cloud-Session', 'liegt in /home/user/kasse', 0],
    ['eine Adresse mit home', 'https://example.com/home/kim', 0]
  ])('behandelt %s richtig', async (_name, body, code) => {
    const { a } = await openTeam()
    expect(await a.call('stand', '--text', body)).toMatchObject({ code })
  })
})
