// Rechnen und Seite des Leitstands: Stufen, Warnungen, Fortschritt und was die Seite daraus macht.
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { readDepartment } from '@scripts/leitstand/dateien.ts'
import { overview as compute, questionId } from '@scripts/leitstand/rechnen.ts'
import type { Department } from '@scripts/leitstand/schema.ts'
import { toHtml } from '@scripts/leitstand/seite.ts'
import { toText } from '@scripts/leitstand/text.ts'
import { file, NOW, runOf, tempFolder, updated } from './leitstand.testutil.ts'

const overview = (run: object, departments: Department[], options: { now: number; behind?: number }) =>
  compute(runOf(run), departments, options)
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
const pack = (part: object) => ({ packages: [{ id: 'offline', ...part }] })
const FREE = pack({ review: { verdict: 'frei', commit: 'abc1234' } })
const RELEASED = { commit: 'abc1234', product: 'frei', ux: 'frei', architecture: 'frei' }
const see = (...files: Department[]) => overview(RUN, files, { now: NOW })
const stage = (...files: Department[]) => see(...files).packages[0]?.stage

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
      { now: NOW, behind: 3 }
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
    const [entry, own] = runOf({
      title: 'Kasse',
      departments: [{ id: 'bau', branch: 'origin/x', file: 'x/bau.json' }, { id: 'bau' }]
    }).departments
    const wrong = {
      '{': 'kein gültiges JSON',
      null: 'erwartet Objekt, da steht nichts',
      '[]': 'updated: fehlt, ist aber nötig',
      '{"updated":"gestern"}': 'updated: erwartet Zeitpunkt wie 2026-01-05T10:30:00Z, da steht ein anderer Text'
    }
    for (const [text, why] of Object.entries(wrong))
      expect(readDepartment(entry!, () => text)).toEqual({
        id: 'bau',
        title: 'bau',
        problem: `Laufdatei auf origin/x ist nicht lesbar. bau.json: ${why}`
      })
    expect(readDepartment(own!, () => '')).toMatchObject({ problem: 'ohne Branch und ohne Stand' })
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

it.each(['p1', 'hoch'])('hält ein Paket mit einem Befund der unlesbaren Schwere %s auf und meldet sie', (severity) => {
  const findings = [{ id: 'K7', package: 'offline', severity, title: 'Bon fehlt', owner: 'bau', state: 'erledgt' }]
  const { packages, warnings } = see(file('bau', { ...pack({ commit: 'abc1234' }), findings }), file('review', FREE))
  expect(packages[0]).toMatchObject({ stage: 'gebaut', hold: `Bon fehlt (${severity}, bau)` })
  expect(warnings).toEqual([
    `Befund K7 hat eine unbekannte Stufe: ${severity}`,
    'Befund K7 hat einen unbekannten Zustand: erledgt. Er gilt als offen; möglich: offen, in Arbeit, geliefert, erledigt'
  ])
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
  const whole = (run: object, ...files: Department[]) => overview({ ...RUN, ...run }, files, { now: NOW })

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

describe('Ein winziges Vorhaben', () => {
  it('ergibt ohne Stränge, Kosten, Fragen, Pakete und Fachbereiche eine Seite ohne leere Abschnitte', () => {
    const html = toHtml(overview({ title: 'Garten' }, [], { now: NOW }))
    const headings = [...html.matchAll(/<h[123][^>]*>([^<]*)</gu)].map(([, text]) => text)
    expect(headings).toEqual([
      'Garten',
      'Wo wir stehen',
      'Wo es hakt',
      'Wo du eingreifen musst',
      'Deine Entscheidungen',
      'Steuern',
      'Auffällig'
    ])
    expect(html.split('<script>')[0]).not.toMatch(/undefined|null|NaN|\[object/u)
  })

  it('zeigt einen Meilenstein ohne Zahlen als noch nicht begonnen', () => {
    const strands = [{ title: 'Beet', milestones: [{ title: 'Säen' }] }]
    const html = toHtml(overview({ title: 'Garten', strands }, [], { now: NOW }))
    expect(html).toContain(
      '<th scope="row">Säen</th><td>0</td><td>0</td><td>0</td><td>0</td><td>0 %</td><td>kommt noch</td>'
    )
  })
})

describe('Fortschritt aus der Datei des Fachbereichs', () => {
  const strands = [
    {
      id: 'bau',
      title: 'Bau',
      milestones: [
        { title: 'Eins', total: 17, built: 3, delivered: 1 },
        { title: 'Zwei', total: 5, built: 4 }
      ]
    }
  ]
  const see = (progress: object, id = 'bau') => overview({ ...RUN, strands }, [file(id, { progress })], { now: NOW })

  it('geht den Zahlen in lauf.json vor, Meilenstein für Meilenstein', () => {
    const { progress } = see({ M1: { built: 17, proven: 2 }, M2: { built: 0, proven: 0 } })
    expect(progress.strands[0]?.milestones).toMatchObject([
      { built: 17, proven: 2, delivered: 1 },
      { built: 0, proven: 0 }
    ])
  })

  it('trifft auch allein den richtigen Meilenstein und meldet einen, den es nicht gibt', () => {
    const { progress, warnings } = see({ M2: { built: 5 }, M9: { built: 1 } })
    expect(progress.strands[0]?.milestones.map(({ built }) => built)).toEqual([3, 5])
    expect(warnings).toEqual(['bau: Fortschritt „M9“ passt zu keinem Meilenstein'])
  })

  it('gilt nur für den Strang mit der Kennung des Fachbereichs', () => {
    expect(see({ M1: { built: 17 } }, 'review').progress.built).toBe(7)
  })
})

it('zeigt eine in lauf.json beantwortete Frage nicht mehr, auch wenn der Fachbereich sie noch stellt', () => {
  const run = { ...RUN, questions: [{ id: 'dauer', text: 'Wie lange?', answer: '30 Tage' }] }
  const asked = file('bau', { questions: [{ id: 'dauer', text: 'Wie lange?' }] })
  expect(overview(run, [asked], { now: NOW }).questions).toEqual([])
})

it('blendet Zugangsdaten aus, egal in welcher Datei sie stehen', () => {
  const secret = 'ghp_abcdefghij0123456789abcdefghij012345'
  const state = see(file('bau', { doing: `baut mit ${secret}` }))
  expect(JSON.stringify(state) + toHtml(state) + toText(state)).not.toContain(secret)
})

describe('Kennung einer Frage', () => {
  it('bleibt, was sie ist, wenn sie schon eine ist, und schreibt Umlaute um', () => {
    const ids = ['dauer', 'Bon Papier', 'Welcher Drucker?', 'Größe', 'Grüße', 'a'.repeat(60)]
    expect(ids.map((id) => questionId({ id }))).toEqual([
      'dauer',
      'bon-papier',
      'welcher-drucker-',
      'groesse',
      'gruesse',
      'a'.repeat(60)
    ])
  })

  it('ist nie dieselbe für verschiedene Texte, auch wenn Zeichen oder das Ende wegfallen', () => {
    const long = 'Wie lange bleiben Bestellungen auf dem Gerät, wenn das Netz ausfällt'
    const ids = ['质量', '价格', '???', '!!!', `${long} und A?`, `${long} und B?`].map((text) => questionId({ text }))
    expect(new Set(ids).size).toBe(ids.length)
    for (const id of ids) {
      expect(id).toMatch(/^[a-z0-9-]{1,60}$/u)
      expect(questionId({ id })).toBe(id)
    }
  })

  it('einer anderen Frage unter vergebener Kennung ändert sich nicht, wenn Fragen dazukommen', () => {
    const asked = file('bau', { questions: [{ id: 'dauer', text: 'Welcher Drucker?' }] })
    const idWith = (...more: object[]) => {
      const run = { ...RUN, questions: [{ id: 'dauer', text: 'Wie lange?', answer: 'ja' }, ...more] }
      return overview(run, [asked], { now: NOW }).questions.at(-1)?.id
    }
    expect(idWith({ id: 'x', text: 'X?' })).toBe(idWith())
    // Und beantwortet verschwindet sie, obwohl der Fachbereich sie weiter unter der alten Kennung führt.
    expect(idWith({ id: idWith(), text: 'Welcher Drucker?', answer: 'Der alte' })).toBeUndefined()
  })
})

it('sagt, wenn eine Antwort noch nicht beim Fachbereich steht, aber nicht im Bericht', () => {
  const run = { ...RUN, questions: [{ id: 'dauer', text: 'Wie lange?', answer: '30 Tage' }] }
  const asked = (answer?: string) => file('bau', { questions: [{ id: 'dauer', text: 'Wie lange?', answer }] })
  const state = overview(run, [asked()], { now: NOW })
  expect(state.warnings).toEqual(['Die Antwort auf „dauer“ fehlt noch in der Laufdatei von bau: weitergeben'])
  expect(toHtml(state, { print: true })).not.toContain('weitergeben')
  expect(overview(run, [asked('30 Tage')], { now: NOW }).warnings).toEqual([])
})

it('nennt unter der Kurzform, dass es um etwas Aufgehaltenes geht', () => {
  const questions = [{ id: 'bon', text: 'Welcher Drucker?', short: 'Drucker', blocks: 'das Verlängern' }]
  expect(toHtml(overview({ ...RUN, questions }, [], { now: NOW }))).toContain('Drucker</a><br>Hält auf: das Verlängern')
})

it('zählt übertragene Tickets nicht als wartende Abnahme', () => {
  const strands = [{ title: 'S', milestones: [{ title: 'M', total: 5, proven: 3, delivered: 2 }] }]
  expect(toHtml(overview({ ...RUN, strands }, [], { now: NOW }))).toContain('<b>1</b><span>belegt, warten')
})

it('sagt neben dem Stand, von wann eine zu alte Kurzfassung ist', () => {
  const headOf = (when: string) =>
    toHtml(overview({ ...RUN, summary: { ...summary, updated: when } }, [], { now: NOW }), { print: true })
  expect(headOf('2026-01-04T10:00:00Z')).toContain('12:00 UTC · Kurzfassung vom 04.01.2026, 10:00 UTC</span>')
  expect(headOf(updated)).not.toContain('Kurzfassung vom')
})

it('macht den Balken bei sehr vielen Meilensteinen schmal genug', () => {
  const strandsOf = (length: number) => [
    { title: 'S', milestones: Array.from({ length }, (_, i) => ({ title: `${i}`, total: 1 })) }
  ]
  const classOf = (length: number) =>
    /class="(track[^"]*)"/u.exec(toHtml(overview({ ...RUN, strands: strandsOf(length) }, [], { now: NOW })))?.[1]
  expect([classOf(5), classOf(200)]).toEqual(['track', 'track many'])
})

describe('Druckfassung', () => {
  it('sagt es ohne Kürzel, Kennungen und Hinweise an den, der den Leitstand pflegt', () => {
    const findings = [
      { id: 'K1', package: 'offline', severity: 'P1', title: 'Umlaute fehlen', owner: 'bau' },
      { id: 'K2', severity: 'P2' }
    ]
    const bau = { ...file('bau', { findings }), title: 'Bau der Kasse' }
    const run = { ...RUN, summary: { ...summary, updated: '2026-01-01T08:00:00Z' } }
    const gone: Department = { id: 'x', title: 'Lager', problem: 'keine Laufdatei auf origin/x' }
    const html = toHtml(overview(run, [bau, gone], { now: NOW }), { print: true })
    expect(html).toContain('Hält: Umlaute fehlen (schwer, zuständig: Bau der Kasse)')
    expect(html).toContain('<li>Lager: kein aktueller Stand</li>')
    expect(html).toContain('geprüft (kein schwerer Fehler offen)')
    expect(html).not.toMatch(/P1|K2|origin|älter als erlaubt/u)
  })

  it('schreibt Zahlen deutsch und ein Ticket in der Einzahl', () => {
    const one = [{ title: 'S', milestones: [{ title: 'M', total: 1, built: 1 }] }]
    const usd = (value: number, strands: object[] = one) =>
      toHtml(overview({ ...RUN, strands, cost: { usd: value } }, [], { now: NOW }), { print: true })
    expect(usd(1118.4)).toContain('<b>1.118,40 $</b>')
    expect(usd(42.5)).toContain('<b>42,50 $</b>')
    expect(usd(505)).toContain('<b>505 $</b>')
    expect(usd(1)).toContain('<b>1</b><span>Ticket insgesamt')
    expect(usd(1)).toContain('1 von 1 Ticket gebaut')
    const metrics = { criteria: { done: 0, total: 1448 } }
    expect(usd(1, [{ title: 'S', metrics }])).toContain('0 von 1.448')
  })

  it('kürzt einen langen Titel im Seitenrand', () => {
    const html = toHtml(overview({ title: 'x'.repeat(300) }, [], { now: NOW }), { print: true })
    expect(html).toContain(`@top-left{content:"${'x'.repeat(80)}\\2026 "`)
  })

  const questions = [{ text: 'Wie lange?', recommendation: '30 Tage', blocks: 'zwei Tickets' }]
  const state = overview({ ...RUN, questions }, [file('bau', { session: 'https://claude.ai/x' })], { now: NOW })
  const print = toHtml(state, { print: true, pdf: true })

  it('kommt ohne Skript, Steuerung, Verweise nach außen und fremde Quellen aus', () => {
    expect(print).not.toMatch(/<script|<link|https:|Steuern<|class="pdf"/u)
  })

  it('nennt Ziel, Frage und Empfehlung und spricht niemanden an', () => {
    for (const text of [
      'Ziel: Läuft ohne Netz.',
      'Wie lange?',
      '30 Tage',
      'Hält auf: zwei Tickets',
      'Braucht eine Entscheidung'
    ])
      expect(print).toContain(text)
    expect(print.replace(/<(?:style|meta)[\s\S]*?>|<button[\s\S]*?<\/button>/gu, '')).not.toMatch(/\b(?:du|dich)\b/u)
  })

  it('schreibt den Titel in den Seitenrand, ohne dass er das Aussehen ändern kann', () => {
    const html = toHtml(overview({ title: 'A"}</style><b>' }, [], { now: NOW }), { print: true })
    expect(html.match(/<\/style>/gu)).toHaveLength(1)
    expect(html).toContain('@top-left{content:"A\\22 \\7d \\3c \\2f style\\3e \\3c b\\3e "')
  })

  it('bietet den Knopf nur an, wenn ein PDF danebenliegt', () => {
    expect(toHtml(state, { pdf: true })).toContain('href="leitstand.pdf" download="leitstand-kasse-2026-01-05.pdf"')
    expect(toHtml(state)).not.toContain('class="pdf"')
  })
})

it('läuft als Befehl: Text auf der Ausgabe, Seite in den Ordner, Exit 1 bei fehlender Laufdatei', () => {
  const folder = tempFolder()
  const run = join(folder, 'lauf.json')
  const page = join(folder, 'seite', 'index.html')
  const command = (...args: string[]) => [resolve('scripts/dev/leitstand.mjs'), ...args, '--lauf', run]
  writeFileSync(run, JSON.stringify({ ...RUN, departments: [{ updated, id: 'bau' }] }))
  expect(execFileSync(process.execPath, command('zeigen'), { encoding: 'utf8' })).toContain('1 Pakete: 1 geplant')
  const env = { ...process.env, PATH: '', PLAYWRIGHT_BROWSERS_PATH: '', MINIMAP_DIAGRAM_BROWSER: '' }
  execFileSync(process.execPath, command('bauen', join(folder, 'seite')), { env })
  expect(readFileSync(page, 'utf8')).toMatch(/^<!DOCTYPE html>/u)
  writeFileSync(run, JSON.stringify({ ...RUN, departments: [{ id: 'bau', branch: '--output=x', file: 'x' }] }))
  expect(() => execFileSync(process.execPath, command('zeigen'), { stdio: 'pipe' })).toThrow()
  expect(existsSync('x')).toBe(false)
}, 60_000)
