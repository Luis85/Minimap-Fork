/**
 * Der Hilfsbefehl der Skills `factory` und `factory-worker` als Prozess gegen echtes Git: Wer sich anmeldet, bekommt ein
 * Paket allein, und kein Schreiber verliert etwas, auch nicht nach einem Abbruch.
 * Sichern, Stand und Warten stehen in eigenen Dateien daneben, damit sie nebeneinander laufen: Unter Windows dauert jeder
 * Aufruf von Git lange, und eine Datei läuft in einem Worker (Zeitgrenze des Jobs).
 */
import { appendFileSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { COORDINATION, HEAD, undertaking } from './factory-command.testutil'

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
