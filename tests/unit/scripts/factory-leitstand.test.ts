// Der Leitstand des Skills `factory`: Stufen und Warnungen aus den Laufdateien, dazu die Seite.
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { toHtml } from '../../../.claude/skills/factory/leitstand-page.mjs'
import { overview, readDepartment, toText } from '../../../.claude/skills/factory/leitstand.mjs'

const NOW = Date.parse('2026-01-05T12:00:00Z')
const updated = '2026-01-05T11:30:00Z'
const RUN = { title: 'Kasse', goal: 'Läuft ohne Netz.', packages: [{ id: 'offline', title: 'Bestellen ohne Netz' }] }
const file = (id: string, part: object) => ({ id, title: id, updated, state: 'arbeitet', doing: 'baut', ...part })
const pack = (part: object) => ({ packages: [{ id: 'offline', ...part }] })
const FREE = pack({ review: { verdict: 'frei', commit: 'abc1234' } })
const RELEASED = { commit: 'abc1234', product: 'frei', ux: 'frei', architecture: 'frei' }
const see = (...files: object[]) => overview(RUN, files, { now: NOW })
const stage = (...files: object[]) => see(...files).packages[0]?.stage

describe('Stufe eines Pakets', () => {
  const built = file('bau', pack({ commit: 'abc1234' }))
  it.each([
    ['geplant', []],
    ['im Bau', [file('bau', pack({ started: true }))]],
    ['gebaut', [built]],
    ['geprüft', [built, file('review', FREE)]],
    ['geprüft', [built, file('review', FREE), file('release', pack({ release: { ...RELEASED, ux: 'nicht frei' } }))]],
    ['freigegeben', [built, file('review', FREE), file('release', pack({ release: RELEASED }))]],
    ['übertragen', [built, file('review', FREE), file('release', pack({ release: RELEASED, delivered: 'abc1234' }))]]
  ])('ist %s', (expected, files) => expect(stage(...files)).toBe(expected))

  it('fällt zurück, wenn nach dem Urteil eine Behebung kam', () => {
    const later = see(file('bau', pack({ commit: 'def5678' })), file('review', FREE))
    expect(later.packages[0]).toMatchObject({ stage: 'gebaut', hold: 'neuer Stand, Prüfung steht aus' })
  })

  it('nennt nach der Behebung einer Ablehnung die ausstehende Freigabe, nicht die alte Ablehnung', () => {
    const fixed = file('bau', pack({ commit: 'def5678' }))
    const review = file('review', pack({ review: { verdict: 'frei', commit: 'def5678' } }))
    const refused = file('release', pack({ release: { ...RELEASED, product: 'nicht frei' } }))
    expect(see(fixed, review, refused).packages[0]).toMatchObject({
      stage: 'geprüft',
      hold: 'neuer Stand, Freigabe steht aus'
    })
  })

  it('zählt ein geprüftes, aufgehaltenes Paket nicht als wartend auf Prüfung', () => {
    const held = Array.from({ length: 5 }, (_, i) => ({
      id: `p${i}`,
      commit: 'abc1234',
      review: { verdict: 'hält', commit: 'abc1234' }
    }))
    expect(see(file('bau', { packages: held })).warnings).toEqual([])
  })

  it('bleibt gebaut, solange ein P0 oder P1 offen ist; ein P2 hält nichts auf', () => {
    const finding = (severity: string) => ({
      findings: [{ id: 'K1', package: 'offline', severity, title: 'Bon fehlt', owner: 'bau' }]
    })
    expect(see(built, file('review', { ...FREE, ...finding('P1') })).packages[0]).toMatchObject({
      stage: 'gebaut',
      hold: 'Bon fehlt (P1, bau)'
    })
    expect(stage(built, file('review', { ...FREE, ...finding('P2') }))).toBe('geprüft')
  })
})

describe('Auffälliges', () => {
  it('nennt fehlende und alte Laufdateien, Befunde ohne Zuständigen, Rückstau und ein bewegtes main', () => {
    const many = Array.from({ length: 5 }, (_, i) => ({ id: `p${i}`, commit: 'abc1234' }))
    const { warnings } = overview(
      RUN,
      [
        file('bau', { packages: many, updated: '2026-01-05T08:00:00Z' }),
        file('review', { findings: [{ id: 'K1', severity: 'P2' }] }),
        { id: 'release', title: 'release', problem: 'keine Laufdatei auf origin/x' }
      ],
      { now: NOW, git: { behind: 3 } }
    )
    expect(warnings).toEqual([
      'release: keine Laufdatei auf origin/x',
      'bau: seit 4 Stunden kein neuer Stand',
      'Befund K1 hat keinen zuständigen Fachbereich',
      '5 gebaute Pakete warten auf Prüfung: erst prüfen und beheben, dann neu beginnen',
      '3 neue Commits in main fehlen im Stand'
    ])
  })

  it('liest eine kaputte Laufdatei als Problem, statt abzubrechen', () => {
    const at = { id: 'bau', branch: 'origin/x', file: 'bau.json' }
    for (const text of ['{', 'null', '[]', '{"updated":"gestern"}'])
      expect(readDepartment(at, () => text)).toEqual({
        id: 'bau',
        title: 'bau',
        problem: 'Laufdatei auf origin/x ist nicht lesbar'
      })
    expect(readDepartment({ id: 'bau' }, () => '')).toMatchObject({ problem: 'ohne Branch und ohne Stand' })
  })
})

it('nennt einen schweren Befund ohne bekanntes Paket, statt ihn zu verschlucken', () => {
  const lost = { findings: [{ id: 'K2', severity: 'P0', title: 'Datenverlust', owner: 'review', package: 'weg' }] }
  expect(see(file('review', lost)).warnings).toEqual(['Schwerer Befund ohne bekanntes Paket: Datenverlust (P0)'])
})

it('zeigt offene Fragen mit Empfehlung zuerst, beantwortete nicht', () => {
  const questions = [
    { text: 'Wie lange?', recommendation: '30 Tage' },
    { text: 'Erledigt?', answer: 'ja' }
  ]
  const text = toText(see(file('bau', { questions })))
  expect(text.indexOf('Wie lange? Empfehlung: 30 Tage')).toBeLessThan(text.indexOf('## Pakete'))
  expect(text).not.toContain('Erledigt?')
})

it('maskiert fremde Werte in der Seite und verlinkt nur https', () => {
  const html = toHtml(see(file('bau', { doing: '<script>x</script>', session: 'javascript:alert(1)' })))
  expect(html).toContain('&lt;script&gt;')
  expect(html).not.toMatch(/<script|javascript:/u)
})

it('läuft als Befehl: Text auf der Ausgabe, Seite in die Datei, Exit 1 bei fehlender Laufdatei', () => {
  const folder = mkdtempSync(join(tmpdir(), 'minimap-leitstand-'))
  try {
    const run = join(folder, 'lauf.json')
    const page = join(folder, 'seite.html')
    const command = [resolve('.claude/skills/factory/leitstand.mjs'), run, '--html', page, '--ohne-git']
    writeFileSync(run, JSON.stringify({ ...RUN, departments: [file('bau', {})] }))
    expect(execFileSync(process.execPath, command, { encoding: 'utf8' })).toContain('1 Pakete: 1 geplant')
    expect(readFileSync(page, 'utf8')).toMatch(/^<!DOCTYPE html>/u)
    writeFileSync(run, JSON.stringify({ ...RUN, departments: [{ id: 'bau', branch: '--output=x', file: 'x' }] }))
    expect(() => execFileSync(process.execPath, command, { stdio: 'pipe' })).toThrow()
  } finally {
    rmSync(folder, { recursive: true, force: true })
  }
})
