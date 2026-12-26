/**
 * Der Hilfsbefehl der Skills `factory` und `factory-worker` als Prozess gegen echtes Git: Wer sich anmeldet, bekommt ein
 * Paket allein, und kein Schreiber verliert etwas, auch nicht nach einem Abbruch.
 */
import { appendFileSync, chmodSync, existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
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
      `vorhaben: "Kasse 'neu'"\nrepository: kasse/laden\npr: 7\nhead: ${HEAD}`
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
    expect(await b!.save()).toMatchObject({ code: 1, err: expect.stringContaining(`Konflikt in ${file}`) })
    expect(await b!.save()).toMatchObject({ code: 1, err: expect.stringContaining('Noch Konfliktzeichen') })
    expect(at.show(file)).toContain('von a')
    const text = readFileSync(b!.file(file), 'utf8')
    expect(text).toContain('von b')
    writeFileSync(b!.file(file), text.replace(/^(<{7}|={7}|>{7}).*\n/gm, ''))
    expect(await b!.save()).toMatchObject(good)
    expect(at.show(file)).toMatch(/von a\n+von b/)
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
    expect(out).toMatch(/\| 01 \| Titel 01 \| vergeben \| kim \| [0-9a-f]+ \d{4}-\d\d-\d\d drei \|/)
    expect(out).toContain('| 03 | Titel 03 | offen, braucht 01 |')
    expect(out).toContain('Frei: 02\n')
    const prompts = at.run(at.lead, 'prompts', '7').out
    expect(prompts).toContain('/factory-worker 7 02')
    expect(prompts).not.toContain('/factory-worker 7 01')
    const block = at.run(at.lead, 'prompts', '7', '--pr-text').out
    expect(block).toMatch(/^<!-- factory:start -->[\s\S]*<!-- factory:ende -->\n$/)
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

  it('weckt die Leitung bei Anmeldung und neuem Commit, nicht bei eigenen Änderungen', async () => {
    at.plan(two)
    expect((await wait(at.lead, 'leitung', '--hoechstens', '0')).out).toContain('Nichts Neues')
    const clone = at.clone('kim')
    const woken = wait(at.lead, 'leitung')
    at.run(clone, 'nehmen', '7', '--wer', 'kim')
    expect((await woken).out).toBe('Neu für leitung:\n- kim: Paket 01: kim übernimmt (pakete/01-lager.md)\n')
    at.git(clone, 'commit', '-q', '--allow-empty', '-m', 'Bon einmal')
    at.git(clone, 'push', '-q', 'origin', 'HEAD:refs/heads/pr-7/01-lager')
    expect((await wait(at.lead, 'leitung')).out).toMatch(/- Paket 01, Branch: [0-9a-f]+ \S+ Bon einmal\n/)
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

  it('meldet beim ersten Blick eines neuen Rechners sofort', async () => {
    at.plan(two)
    const clone = at.clone('neu')
    expect((await wait(clone, 'leitung')).out).toContain('Erster Blick auf diesem Rechner')
  })
})
