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
const summary = {
  updated,
  headline: 'Der erste Meilenstein ist gebaut.',
  where: ['Drei Tickets sind fertig.'],
  stuck: ['Der Drucker fehlt.']
}
const RUN = {
  title: 'Kasse',
  goal: 'Läuft ohne Netz.',
  summary,
  packages: [{ id: 'offline', title: 'Bestellen ohne Netz' }]
}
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

  it('zählt auch einen Befund, den der Art-Director in lauf.json führt', () => {
    const findings = [{ id: 'K4', package: 'offline', severity: 'P0', title: 'Kasse stürzt ab', owner: 'bau' }]
    const { packages, summary: brief } = overview({ ...RUN, findings }, [built, file('review', FREE)], { now: NOW })
    expect(packages[0]).toMatchObject({ stage: 'gebaut', hold: 'Kasse stürzt ab (P0, bau)' })
    expect(brief.status).toBe('Hakt')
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

describe('Fragen mit gleicher Kennung', () => {
  const ask = (...questions: object[]) => ({ questions: questions.map((one) => ({ id: 'dauer', ...one })) })
  const both = (own: object, theirs: object) =>
    overview({ ...RUN, ...ask(own) }, [file('bau', ask(theirs))], { now: NOW })
  const reworded = { text: 'Wie lange?', asks: 'Kriterium 8?' }

  it('stehen einmal da, in der Fassung des Art-Directors, mit dem, was sie aufhalten', () => {
    const { questions, warnings, summary: brief } = both(reworded, { text: 'Kriterium 8?', blocks: '17 Tickets' })
    expect(questions).toMatchObject([{ id: 'dauer', text: 'Wie lange?', blocks: '17 Tickets' }])
    expect(warnings).toEqual([])
    expect(brief.status).toBe('Braucht dich')
  })

  it('bleiben beantwortet, auch wenn der Fachbereich sie noch führt', () => {
    expect(both({ ...reworded, answer: '30 Tage' }, { text: 'Kriterium 8?' }).questions).toEqual([])
  })

  it('verschwinden nicht, wenn der Fachbereich etwas anderes fragt', () => {
    const { questions, warnings } = both(
      { text: 'Wie lange?', answer: 'ja' },
      { text: 'Welcher Drucker?', blocks: '17 Tickets' }
    )
    expect(questions).toMatchObject([{ text: 'Welcher Drucker?', blocks: '17 Tickets' }])
    expect(questions[0]?.id).not.toBe('dauer')
    expect(warnings).toEqual(['Die Kennung dauer steht für zwei verschiedene Fragen; beide sind zu sehen'])
  })
})

it('schließt einen Befund nicht aus lauf.json, solange ein Fachbereich ihn offen führt', () => {
  const lost = { id: 'K5', package: 'offline', severity: 'P0', title: 'Kasse steht', owner: 'bau' }
  const run = { ...RUN, findings: [{ id: 'K5', state: 'erledigt' }] }
  expect(overview(run, [file('bau', { findings: [lost] })], { now: NOW }).summary.status).toBe('Hakt')
  expect(overview({ ...RUN, findings: [{ ...lost, state: 'erledigt' }] }, [], { now: NOW }).findings).toEqual([])
})

it('meldet eine Stufe, die es nicht gibt, statt sie zu übergehen', () => {
  const odd = { findings: [{ id: 'K6', severity: 'p0', owner: 'bau' }] }
  expect(see(file('bau', odd)).warnings).toEqual(['Befund K6 hat eine unbekannte Stufe: p0'])
})

it('warnt nicht vor einem Befund, den das Review noch nicht eingestuft hat', () => {
  expect(see(file('bau', { findings: [{ id: 'K3', state: 'in Arbeit' }] })).warnings).toEqual([])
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

describe('Das ganze Vorhaben', () => {
  const milestones = [
    { title: 'M1', total: 10, built: 6, proven: 2 },
    { title: 'M2', total: 30 }
  ]
  const whole = (run: object, ...files: object[]) => overview({ ...RUN, ...run }, files, { now: NOW })

  it('zählt Tickets über alle Stränge; belegt gilt auch als gebaut, mehr als alle gibt es nicht', () => {
    const strands = [
      { title: 'Umbau', milestones },
      { title: 'Rahmen', milestones: [{ title: 'R1', total: 5, proven: 9, delivered: 1 }] }
    ]
    expect(whole({ strands }).progress).toMatchObject({ total: 45, built: 11, proven: 7, delivered: 1 })
    const html = toHtml(whole({ strands }))
    expect(html).toContain('<b>45</b><span>Tickets insgesamt')
    expect(html).toContain('<b>11</b><span>gebaut, das sind 24 %')
    expect(html).toContain('<b>34</b><span>noch offen')
  })

  it('nennt je Pull Request Tickets, offene Tickets und gelieferte Metriken; ohne Angabe fehlt die Zahl', () => {
    const metrics = {
      ready: 0,
      next: '2, sobald frei',
      yours: 3,
      criteria: { done: 4, total: 90 },
      areas: [{ title: 'Git', total: 14, built: 1 }]
    }
    const html = toHtml(whole({ strands: [{ title: 'Umbau', milestones, metrics }] }))
    for (const part of [
      '<b>40</b><span>Tickets<',
      '<b>34</b><span>offen',
      '<b>0</b><span>davon jetzt baubar',
      '2, sobald frei',
      '<b>3</b><span>Tickets für dich',
      '4 von 90',
      '1 von 14'
    ])
      expect(html).toContain(part)
    expect(html).toContain('<td>10</td><td>6</td><td>2</td><td>4</td><td>60 %</td>')
    const bare = toHtml(whole({ strands: [{ title: 'Umbau', milestones }] }))
    for (const part of ['jetzt baubar', 'Tickets für dich', 'Abnahmekriterien', 'nach Bereich'])
      expect(bare).not.toContain(part)
  })

  it('stellt Kurzfassung und Eingriffe des Nutzers vor alles andere', () => {
    const questions = [{ id: 'Bon!', text: 'Welcher Drucker?', recommendation: 'Der alte', blocks: 'zwei Tickets' }]
    const html = toHtml(whole({ questions }))
    const order = [
      'Der erste Meilenstein ist gebaut.',
      'Wo wir stehen',
      'Wo es hakt',
      'Wo du eingreifen musst',
      'Deine Entscheidungen'
    ]
    const places = order.map((text) => html.indexOf(text))
    expect(places).toEqual([...places].sort((a, b) => a - b))
    expect(html).toContain('href="#frage-bon-"')
    expect(html).toContain('data-choice="empfehlung"')
  })

  it.each([
    ['Braucht dich', { questions: [{ text: 'Was?', blocks: 'alles' }] }, []],
    ['Läuft', { questions: [{ text: 'Was?' }] }, []],
    ['Hakt', {}, [file('review', { findings: [{ id: 'K1', severity: 'P0', owner: 'review', package: 'offline' }] })]]
  ])('nennt den Zustand als Wort: %s', (word, run, files) => expect(whole(run, ...files).summary.status).toBe(word))

  it('meldet eine alte Kurzfassung', () => {
    const old = { ...summary, updated: '2026-01-05T08:00:00Z' }
    expect(whole({ summary: old }).warnings).toEqual(['Die Kurzfassung ist älter als erlaubt oder fehlt'])
  })
})

it('maskiert fremde Werte in der Seite und verlinkt nur https', () => {
  const html = toHtml(see(file('bau', { doing: '<script>x</script>', session: 'javascript:alert(1)' })))
  expect(html).toContain('&lt;script&gt;')
  // Nur das eigene Skript der Seite.
  expect(html.match(/<script/gu)).toHaveLength(1)
  expect(html).not.toContain('javascript:')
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
