/**
 * Der Hilfsbefehl der Skills `factory` und `factory-worker` als Prozess gegen echtes Git: Wer sich anmeldet, bekommt ein
 * Paket allein, und kein Schreiber verliert etwas, auch nicht nach einem Abbruch.
 */
import { appendFileSync, chmodSync, existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { once } from 'node:events'
import { createServer, type AddressInfo } from 'node:net'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { COORDINATION, HEAD, packageFile, undertaking } from './factory-command.testutil'

vi.setConfig({ testTimeout: 120_000, hookTimeout: 60_000 })
let at: ReturnType<typeof undertaking>
beforeEach(() => {
  at = undertaking()
})
afterEach(() => at.remove())

const good = { code: 0, err: '' }
const two = { '01-lager': {}, '02-bon': {} }

describe('anlegen', () => {
  it('legt einen verwaisten Branch an und lässt den Arbeitsbaum des Nutzers, wie er ist', () => {
    const before = [at.git(at.lead, 'rev-parse', 'HEAD'), at.git(at.lead, 'branch', '--show-current')]
    expect(at.create()).toMatchObject(good)
    expect(at.git(at.remote, 'rev-list', '--count', COORDINATION)).toBe('1')
    expect(at.show('KOORDINATION.md')).toContain(
      `vorhaben: "Kasse 'neu'"\nrepository: kasse/laden\npr-repository: kasse/laden\npr: 7\nhead: ${HEAD}`
    )
    expect(at.show('KOORDINATION.md')).not.toMatch(/\{\{|\r/)
    expect(existsSync(join(at.folder(at.lead, 'leitung'), 'VERBESSERUNGEN.md'))).toBe(true)
    expect([at.git(at.lead, 'rev-parse', 'HEAD'), at.git(at.lead, 'branch', '--show-current')]).toEqual(before)
    expect(at.git(at.lead, 'status', '--porcelain', '--', 'app.txt')).toBe('')
  })

  it('überschreibt keine vorhandene Koordination', () => {
    at.create()
    const before = at.git(at.remote, 'rev-parse', COORDINATION)
    expect(at.create()).toMatchObject({ code: 1, err: expect.stringContaining('gibt es schon') })
    expect(at.git(at.remote, 'rev-parse', COORDINATION)).toBe(before)
  })

  it('baut nicht auf dem Ordner einer gelöschten Koordination auf', () => {
    at.plan(two)
    const worker = at.clone('kim')
    at.run(worker, 'nehmen', '7', '--wer', 'kim')
    const drop = () => at.git(at.remote, 'update-ref', '-d', `refs/heads/${COORDINATION}`)
    drop()
    expect(at.create()).toMatchObject({ code: 1, err: expect.stringContaining('früheren Koordination') })
    expect(at.git(at.remote, 'branch', '--list', COORDINATION)).toBe('')
    at.git(at.lead, 'worktree', 'remove', '--force', at.folder(at.lead, 'leitung'))
    expect(at.create()).toMatchObject(good)
    expect(at.run(worker, 'sichern', '7', '--wer', 'kim').err).toContain('früheren Koordination')
  })
})

describe('nehmen', () => {
  it('gibt ein Paket genau einem von zweien, die es zugleich wollen, und sagt es dem anderen', async () => {
    at.plan(two)
    const names = ['codex-windows', 'claude-mac', 'codex-linux']
    const clones = names.map((name) => at.clone(name))
    const rans = await Promise.all(names.map((name, i) => at.start(clones[i]!, 'nehmen', '7', '01', '--wer', name)))
    const winner = names.filter((_name, i) => rans[i]!.code === 0)
    expect(winner).toHaveLength(1)
    expect(at.show('pakete/01-lager.md')).toContain(`status: vergeben\nworker: ${winner[0]}\n`)
    for (const { code, err } of rans.filter((ran) => ran.code !== 0)) {
      expect(code).toBe(1)
      expect(err).toContain(`Paket 01 hat schon ${winner[0]} (vergeben). Frei: 02 Titel 02`)
    }
  })

  it('gibt zweien ohne Nummer zugleich verschiedene Pakete, auch im selben Klon', async () => {
    at.plan(two)
    const rans = await Promise.all(['a', 'b'].map((name) => at.start(at.lead, 'nehmen', '7', '--wer', name)))
    expect(rans).toMatchObject([good, good])
    const workers = ['01-lager', '02-bon'].map((name) => /worker: (\w)/.exec(at.show(`pakete/${name}.md`))?.[1])
    expect(workers.sort()).toEqual(['a', 'b'])
    expect(at.run(at.lead, 'nehmen', '7', '--wer', 'c')).toMatchObject({
      code: 1,
      err: 'Gerade ist kein Paket frei.\n'
    })
  })

  it('setzt nach einem Abbruch zwischen Anmeldung und Branch fort und lässt einen vorhandenen Branch stehen', () => {
    at.plan(two)
    expect(at.run(at.lead, 'nehmen', '7', '--wer', 'kim')).toMatchObject(good)
    expect(at.git(at.remote, 'rev-parse', 'pr-7/01-lager')).toBe(at.git(at.remote, 'rev-parse', HEAD))
    at.git(at.remote, 'update-ref', '-d', 'refs/heads/pr-7/01-lager')
    const claimed = at.git(at.remote, 'rev-parse', COORDINATION)
    expect(at.run(at.lead, 'nehmen', '7', '--wer', 'kim').out).toContain('Schon deins: Paket 01')
    expect(at.git(at.remote, 'rev-parse', COORDINATION)).toBe(claimed)
    expect(at.git(at.remote, 'rev-parse', 'pr-7/01-lager')).toBe(at.git(at.remote, 'rev-parse', HEAD))

    at.git(at.lead, 'commit', '-q', '--allow-empty', '-m', 'Arbeit')
    at.git(at.lead, 'push', '-q', 'origin', 'HEAD:refs/heads/pr-7/01-lager')
    const work = at.git(at.lead, 'rev-parse', 'HEAD')
    expect(at.run(at.lead, 'nehmen', '7', '01', '--wer', 'kim')).toMatchObject(good)
    expect(at.git(at.remote, 'rev-parse', 'pr-7/01-lager')).toBe(work)
  })

  it('gibt einer zweiten Sitzung mit gleichem Namen das Paket nicht, außer sie nennt die Nummer', () => {
    at.plan(two)
    at.run(at.lead, 'nehmen', '7', '--wer', 'kim')
    const other = at.clone('zweiter')
    expect(at.run(other, 'nehmen', '7', '--wer', 'kim')).toMatchObject({
      code: 1,
      err: expect.stringContaining('Unter dem Namen kim arbeitet schon eine Sitzung an Paket 01')
    })
    expect(at.run(other, 'nehmen', '7', '01', '--wer', 'kim').out).toMatch(/^Schon deins: .*\nNur weitermachen, wenn/)
  })

  it('weist darauf hin, wenn unter dem Namen schon ein anderes Paket läuft', () => {
    at.plan(two)
    expect(at.run(at.lead, 'nehmen', '7', '01', '--wer', 'kim').out).not.toContain('läuft auch')
    expect(at.run(at.clone('zweite'), 'nehmen', '7', '02', '--wer', 'kim').out).toContain(
      'Unter kim läuft auch Paket 01.'
    )
  })

  it('läuft zu Ende, wenn der Leser die Ausgabe abbricht', async () => {
    at.plan(two)
    expect(await at.startCut(at.lead, 'nehmen', '7', '--wer', 'kim')).toMatchObject(good)
    expect(at.show('pakete/01-lager.md')).toContain('worker: kim')
    expect(at.git(at.remote, 'branch', '--list', 'pr-7/*')).toContain('pr-7/01-lager')
  })

  it('gibt nichts heraus, dessen Blocker nicht übernommen ist', () => {
    at.plan({ '01-lager': { status: 'geliefert', worker: 'kim', commit: 'abcdef1' }, '02-bon': { braucht: '[01]' } })
    expect(at.run(at.lead, 'nehmen', '7', '2', '--wer', 'rae').err).toContain('ist noch nicht frei, es braucht 01')
  })

  it('kommt mit einem flachen Klon eines einzigen Branchs und anderem Namen des Remotes aus', () => {
    at.plan(two)
    const clone = at.clone('flach', '--depth=1', '--single-branch', '--origin', 'gabel')
    expect(at.run(clone, 'nehmen', '7', '--wer', 'kim')).toMatchObject(good)
    expect(at.git(clone, 'rev-parse', '--is-shallow-repository')).toBe('true')
    appendFileSync(join(at.folder(clone, 'kim'), 'pakete', '01-lager.md'), 'fertig\r\n')
    expect(at.run(clone, 'sichern', '7', '--wer', 'kim')).toMatchObject(good)
    expect(at.show('pakete/01-lager.md')).toMatch(/fertig$/)
    expect(at.show('pakete/01-lager.md')).not.toContain('\r')
    expect(at.run(clone, 'stand', '7')).toMatchObject(good)
  })
})

describe('sichern', () => {
  /** Zwei Klone mit je einem angemeldeten Worker. */
  const workers = () => {
    at.plan(two)
    return ['a', 'b'].map((name) => {
      const clone = at.clone(name)
      at.run(clone, 'nehmen', '7', '--wer', name)
      const file = (path: string) => join(at.folder(clone, name), path)
      return { name, clone, file, save: () => at.start(clone, 'sichern', '7', '--wer', name, '-m', `von ${name}`) }
    })
  }

  it('behält, was zwei zugleich schreiben, auch in derselben Liste', async () => {
    const both = workers()
    for (const { name, file } of both) {
      appendFileSync(file('VERBESSERUNGEN.md'), `- ${name}: Eintrag\n`)
      appendFileSync(file(name === 'a' ? 'pakete/01-lager.md' : 'pakete/02-bon.md'), `Ergebnis ${name}\n`)
    }
    expect(await Promise.all(both.map((one) => one.save()))).toMatchObject([good, good])
    expect(at.show('VERBESSERUNGEN.md')).toMatch(/- [ab]: Eintrag\n- [ab]: Eintrag/)
    expect(at.show('pakete/01-lager.md')).toContain('Ergebnis a')
    expect(at.show('pakete/02-bon.md')).toContain('Ergebnis b')
  })

  it('hält bei einem Konflikt an, nennt die Datei und setzt nach dem Bereinigen fort', async () => {
    const [a, b] = workers()
    const file = 'pakete/01-lager.md'
    const edit = (path: string, text: string) => writeFileSync(path, readFileSync(path, 'utf8').replace('(leer)', text))
    edit(a!.file(file), 'von a')
    edit(b!.file(file), 'von b')
    expect(await a!.save()).toMatchObject(good)
    expect(await b!.save()).toMatchObject({
      code: 1,
      err: expect.stringContaining(`${file}: Oben (HEAD) steht die Fassung vom Remote`)
    })
    expect(await b!.save()).toMatchObject({ code: 1, err: expect.stringContaining('Noch Konfliktzeichen') })
    expect(at.show(file)).toContain('von a')
    const text = readFileSync(b!.file(file), 'utf8')
    expect(text).toContain('von b')
    writeFileSync(b!.file(file), text.replace(/^(<{7}|={7}|>{7}).*\n/gm, ''))
    expect(await b!.save()).toMatchObject(good)
    expect(at.show(file)).toMatch(/von a\n+von b/)
  })

  it('sagt es, wenn eine Seite eine geänderte Datei gelöscht hat', async () => {
    const [a] = workers()
    at.run(at.lead, 'sichern', '7')
    rmSync(join(at.folder(at.lead, 'leitung'), 'pakete', '01-lager.md'))
    at.run(at.lead, 'sichern', '7')
    appendFileSync(a!.file('pakete/01-lager.md'), 'weiter\n')
    const { code, err } = await a!.save()
    expect(code).toBe(1)
    expect(err).toContain('pakete/01-lager.md: Eine Seite hat die Datei gelöscht')
    expect(err).not.toContain('Oben (HEAD)')
  })

  it('sagt einem Worker, wenn ihm das Paket nicht mehr gehört', async () => {
    const [a] = workers()
    at.run(at.lead, 'sichern', '7')
    at.write(at.folder(at.lead, 'leitung'), { 'pakete/01-lager.md': packageFile('01-lager', { titel: 'neu' }) })
    at.run(at.lead, 'sichern', '7')
    at.run(at.lead, 'nehmen', '7', '01', '--wer', 'rae')
    appendFileSync(a!.file('pakete/01-lager.md'), 'weiter\n')
    expect((await a!.save()).out).toContain('Befund: Paket 01 gehört rae, nicht dir.')
  })

  it('lässt Hooks des Klons aus, die das Projekt erwarten', () => {
    at.plan(two)
    for (const name of ['pre-commit', 'pre-push', 'post-checkout']) {
      const hook = join(at.lead, '.git', 'hooks', name)
      writeFileSync(hook, '#!/bin/sh\nexit 1\n')
      chmodSync(hook, 0o755)
    }
    appendFileSync(join(at.folder(at.lead, 'leitung'), 'KOORDINATION.md'), 'Nachricht\n')
    expect(at.run(at.lead, 'sichern', '7')).toMatchObject(good)
    expect(at.run(at.lead, 'nehmen', '7', '--wer', 'kim')).toMatchObject(good)
  })

  it('setzt fort, wenn die Lösung eines Konflikts die fremde Fassung ist', async () => {
    const [a, b] = workers()
    const file = 'pakete/01-lager.md'
    for (const one of [a!, b!]) writeFileSync(one.file(file), packageFile('01-lager', { titel: one.name }))
    await a!.save()
    expect((await b!.save()).code).toBe(1)
    writeFileSync(b!.file(file), `${at.show(file)}\n`)
    expect(await b!.save()).toMatchObject(good)
    expect(at.show(file)).toContain('titel: a')
  })

  it('pusht einen Commit, der nach einem Abbruch liegen blieb', async () => {
    const [a] = workers()
    appendFileSync(a!.file('pakete/01-lager.md'), 'liegen geblieben\n')
    at.git(at.folder(a!.clone, 'a'), 'commit', '-qam', 'nicht gepusht')
    expect(at.run(at.lead, 'sichern', '7')).toMatchObject(good)
    expect(await a!.save()).toMatchObject(good)
    expect(at.show('pakete/01-lager.md')).toContain('liegen geblieben')
  })

  it.skipIf(process.platform === 'win32')('nennt den Grund, wenn der Remote jeden Push ablehnt', () => {
    at.plan(two)
    const hook = join(at.remote, 'hooks', 'pre-receive')
    writeFileSync(hook, '#!/bin/sh\necho gesperrt >&2\nexit 1\n')
    chmodSync(hook, 0o755)
    const file = join(at.folder(at.lead, 'leitung'), 'KOORDINATION.md')
    appendFileSync(file, 'Nachricht\n')
    expect(at.run(at.lead, 'sichern', '7')).toMatchObject({ code: 1, err: expect.stringContaining('gesperrt') })
    rmSync(hook)
    expect(at.run(at.lead, 'sichern', '7').out).toContain('Gesichert')
    expect(at.show('KOORDINATION.md')).toContain('Nachricht')
  })

  it('sagt, wenn in diesem Ordner nichts zu sichern war', () => {
    at.plan(two)
    expect(at.run(at.lead, 'sichern', '7').out).toContain('Nichts zu sichern')
  })
})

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
