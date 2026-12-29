/** `factory.mjs stand`, `prompts` und `warten` als Prozess gegen echtes Git: Was sie melden, und wen sie wecken. */
import { appendFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs'
import { once } from 'node:events'
import { createServer, type AddressInfo } from 'node:net'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { HEAD, packageFile, undertaking } from './factory-command.testutil'

vi.setConfig({ testTimeout: 120_000, hookTimeout: 60_000 })
let at: ReturnType<typeof undertaking>
beforeEach(() => {
  at = undertaking()
})
afterEach(() => at.remove())

const good = { code: 0, err: '' }
const two = { '01-lager': {}, '02-bon': {} }

describe('stand und prompts', () => {
  it('nennt freie Pakete und den letzten Commit; Startprompts gibt es nur für freie', () => {
    at.plan({ ...two, '03-druck': { braucht: '[01]' } })
    at.run(at.lead, 'nehmen', '7', '01', '--wer', 'kim')
    const { code, out } = at.run(at.lead, 'stand', '7')
    expect(code).toBe(0)
    expect(out).toMatch(/\| 01 \| Titel 01 \| vergeben \| kim \| nichts Neues \|/)
    expect(out).toMatch(/Leitung zuletzt: .+: Pakete\n/)
    expect(out).toContain('| 03 | Titel 03 | offen, braucht 01 |')
    expect(out).toContain('Frei: 02\n')
    const prompts = at.run(at.lead, 'prompts', '7').out
    expect(prompts).toContain('/factory-worker 7 02')
    expect(prompts).not.toContain('/factory-worker 7 01')
    const block = at.run(at.lead, 'prompts', '7', '--pr-text').out
    expect(block).toMatch(/^<!-- factory:start -->[\s\S]*<!-- factory:ende -->\n$/)
  })

  it('nennt den Pull Request im Ziel und Paket-PRs im Fork', () => {
    at.create('--pr-repo', 'acme/kiosk')
    at.write(at.folder(at.lead, 'leitung'), { 'pakete/01-lager.md': packageFile('01-lager', { pr: '43' }) })
    at.run(at.lead, 'sichern', '7')
    const block = at.run(at.lead, 'prompts', '7', '--pr-text').out
    expect(block).toContain('https://github.com/acme/kiosk/pull/7')
    expect(block).toContain('git fetch https://github.com/kasse/laden factory/7/koordination')
    expect(block).toContain('| kasse/laden#43 |')
  })

  it('meldet eine Lieferung, deren Commit nicht auf dem Paket-Branch liegt', () => {
    at.plan(two)
    at.run(at.lead, 'nehmen', '7', '--wer', 'kim')
    const deliver = (commit: string) => {
      const file = packageFile('01-lager', { status: 'geliefert', worker: 'kim', commit })
      at.write(at.folder(at.lead, 'kim'), { 'pakete/01-lager.md': file })
      at.run(at.lead, 'sichern', '7', '--wer', 'kim')
      return at.run(at.lead, 'stand', '7')
    }
    const wrong = deliver('deadbeefdead')
    expect(wrong.code).toBe(1)
    expect(wrong.out).toContain('Befund: pakete/01-lager.md: deadbeefdead liegt nicht auf pr-7/01-lager')
    expect(deliver(at.git(at.remote, 'rev-parse', '--short=10', 'pr-7/01-lager'))).toMatchObject(good)
  })

  it('endet bei Befunden mit 1 und reicht Fremdes nie an Git oder in den Block weiter', () => {
    const evil = '--upload-pack=touch gehackt'
    const { out } = at.plan({
      '01-lager': { branch: evil, titel: '"<!-- factory:ende --> @kim `x`"' },
      '02-bon': { worker: '../../b', status: 'vergeben' }
    })
    expect(out).toContain('Befund: pakete/01-lager.md: `branch` ist nicht pr-7/01-lager')
    const ran = at.run(at.lead, 'stand', '7')
    expect(ran.code).toBe(1)
    expect(ran.out).toContain('Befund: pakete/02-bon.md: `worker` hat andere Zeichen')
    expect(at.run(at.lead, 'nehmen', '7', '01', '--wer', 'kim').code).toBe(1)
    const block = at.run(at.lead, 'prompts', '7', '--pr-text').out
    expect(block.match(/factory:ende -->/g)).toHaveLength(1)
    expect(block).not.toContain('@kim')
    at.write(at.folder(at.lead, 'leitung'), {
      'KOORDINATION.md': `---\nvorhaben: x\nrepository: a/b\npr: 7\nhead: "${evil}"\n---\n`
    })
    at.run(at.lead, 'sichern', '7')
    for (const call of [
      ['prompts', '7'],
      ['nehmen', '7', '--wer', 'kim']
    ])
      expect(at.run(at.lead, ...call)).toMatchObject({ code: 1, err: expect.stringContaining('`head` fehlt') })
    expect(existsSync(join(at.lead, 'gehackt'))).toBe(false)
  })

  it.each([
    ['stand', '7; ls'],
    ['nehmen', '7', '--wer', '../x'],
    ['nehmen', '7'],
    ['nehmen', '7', '../01', '--wer', 'kim'],
    ['stand', '7', '--remote', '--upload-pack=x'],
    ['constructor', '7']
  ])('weist einen unbrauchbaren Aufruf ab: %j', (...args) => {
    const { code, err } = at.run(at.lead, ...args)
    expect(code).toBe(1)
    expect(err).not.toMatch(/^\s+at /m)
  })
})

describe('warten', () => {
  const wait = (cwd: string, who: string, ...more: string[]) =>
    at.start(cwd, 'warten', '7', '--wer', who, '--takt', '0.2', '--hoechstens', '1', ...more)

  it('weckt die Leitung bei einem Eintrag, nicht bei eigenen, und nennt neue Commits nur dazu', async () => {
    at.plan(two)
    expect((await wait(at.lead, 'leitung', '--hoechstens', '0')).out).toContain('Nichts Neues')
    const clone = at.clone('kim')
    const woken = wait(at.lead, 'leitung')
    at.run(clone, 'nehmen', '7', '--wer', 'kim')
    expect((await woken).out).toBe('Neu für leitung:\n- kim: Paket 01: kim übernimmt (pakete/01-lager.md)\n')
    at.git(clone, 'commit', '-q', '--allow-empty', '-m', 'Bon einmal')
    at.git(clone, 'push', '-q', 'origin', 'HEAD:refs/heads/pr-7/01-lager')
    expect((await wait(at.lead, 'leitung', '--hoechstens', '0')).out).toContain('Nichts Neues')
    appendFileSync(join(at.folder(clone, 'kim'), 'pakete', '01-lager.md'), 'Teil fertig\n')
    at.run(clone, 'sichern', '7', '--wer', 'kim', '-m', 'Teil')
    expect((await wait(at.lead, 'leitung')).out).toMatch(
      /- kim: Teil .*\n- Paket 01, Branch: [0-9a-f]+, .+: Bon einmal\n/
    )
    expect((await wait(at.lead, 'leitung', '--hoechstens', '0')).out).toContain('Nichts Neues')
  })

  it('weckt einen Worker nur bei seinem Paket und der Koordination, auch wenn es vorher geschah', async () => {
    at.plan(two)
    const clone = at.clone('kim')
    at.run(clone, 'nehmen', '7', '--wer', 'kim')
    const folder = at.folder(at.lead, 'leitung')
    const change = (name: string) => {
      at.run(at.lead, 'sichern', '7')
      const path = join(folder, 'pakete', name)
      writeFileSync(path, readFileSync(path, 'utf8').replace('(leer)', 'Antwort'))
      at.run(at.lead, 'sichern', '7', '-m', `zu ${name}`)
    }
    change('02-bon.md')
    expect((await wait(clone, 'kim', '--hoechstens', '0')).out).toContain('Nichts Neues')
    change('01-lager.md')
    expect((await wait(clone, 'kim')).out).toBe('Neu für kim:\n- leitung: zu 01-lager.md (pakete/01-lager.md)\n')
  })

  it('sagt der alten Leitung, dass eine neue schreibt, und der neuen nichts von sich', async () => {
    at.plan(two)
    const clone = at.clone('neu')
    at.run(clone, 'sichern', '7')
    appendFileSync(join(at.folder(clone, 'leitung'), 'KOORDINATION.md'), 'Nachricht\n')
    at.run(clone, 'sichern', '7', '-m', 'übernommen')
    expect((await wait(at.lead, 'leitung')).out).toContain('Eine andere Sitzung unter deinem Namen leitung: übernommen')
    expect((await wait(clone, 'leitung', '--hoechstens', '0')).out).toContain('Nichts Neues')
  })

  it('weckt einen Worker ohne Arbeit, sobald ein Paket frei wird', async () => {
    const done = { status: 'geliefert', worker: 'kim', commit: 'abcdef1' }
    at.plan({ '01-lager': done, '02-bon': { status: 'vergeben', worker: 'rae' }, '03-druck': { braucht: '[02]' } })
    for (const who of ['kim', 'rae']) at.run(at.lead, 'sichern', '7', '--wer', who)
    at.write(at.folder(at.lead, 'leitung'), { 'pakete/03-druck.md': packageFile('03-druck') })
    at.run(at.lead, 'sichern', '7')
    expect((await wait(at.lead, 'kim')).out).toBe('Neu für kim:\n- Frei: 03 Titel 03\n')
    expect((await wait(at.lead, 'rae', '--hoechstens', '0')).out).toContain('Nichts Neues')
  })

  it('gibt auf, wenn der Remote nicht antwortet', async () => {
    const silent = createServer().listen(0, '127.0.0.1')
    await once(silent, 'listening')
    const { port } = silent.address() as AddressInfo
    const { tryGit } = (await import(pathToFileURL(join(process.cwd(), '.claude/skills/factory/git.mjs')).href)) as {
      tryGit: (args: string[], options: { timeout: number }) => unknown
    }
    try {
      expect(() => tryGit(['ls-remote', `git://127.0.0.1:${port}/x`], { timeout: 500 })).toThrow('antwortet seit 0.5 s')
    } finally {
      silent.close()
    }
  })

  it('meldet beim ersten Blick eines neuen Rechners sofort', async () => {
    at.plan(two)
    const clone = at.clone('neu')
    expect((await wait(clone, 'leitung')).out).toContain('Erster Blick auf diesem Rechner')
  })
})
