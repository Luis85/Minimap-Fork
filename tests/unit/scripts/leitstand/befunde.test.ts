// Derselbe Befund oder dasselbe Paket in mehreren Laufdateien: Keine Angabe geht verloren, und ein schwerer verschwindet nie still.
import { describe, expect, it } from 'vitest'
import { overview } from '@scripts/leitstand/rechnen.ts'
import { file, NOW, runOf, updated, workshop } from './leitstand.testutil.ts'

const RUN = runOf({ title: 'Kasse', summary: { updated }, packages: [{ id: 'offline' }] })
const pack = (part: object) => ({ packages: [{ id: 'offline', ...part }] })
const FREE = pack({ review: { verdict: 'frei', commit: 'abc1234' } })

describe('Ein Befund in mehreren Dateien', () => {
  const lost = { id: 'F1', package: 'offline', severity: 'P0', title: 'Datenverlust', owner: 'bau' }
  const both = (one: object, two: object) =>
    overview(
      RUN,
      [
        file('review', { ...FREE, findings: [one] }),
        file('bau', { ...pack({ commit: 'abc1234' }), findings: [{ id: 'F1', ...two }] })
      ],
      { now: NOW }
    )
  const held = { stage: 'gebaut', hold: 'Datenverlust (P0, bau)' }

  it.each([{ severity: null }, { severity: '' }, { package: null, title: '' }])(
    'verliert keine Angabe durch eine leere: %j',
    (part) => {
      const { packages, warnings, summary: brief } = both(lost, { state: 'in Arbeit', ...part })
      expect([packages[0], brief.status, warnings]).toMatchObject([held, 'Hakt', []])
    }
  )

  it.each([
    [lost, { severity: 'P2', title: 'Tippfehler', package: 'weg', state: 'erledigt', commit: 'abc1234' }],
    [
      { ...lost, id: 'F1', severity: 'P2', title: 'Tippfehler', state: 'erledigt', commit: 'abc1234' },
      { ...lost, state: 'offen' }
    ]
  ])('gilt mit der schwersten offenen Schwere und meldet den Widerspruch', (one, two) => {
    const { packages, warnings, summary: brief } = both(one, two)
    expect([packages[0], brief.status]).toMatchObject([held, 'Hakt'])
    expect(warnings).toEqual([
      expect.stringContaining('Befund F1 steht mit verschiedenen Schweren in den Laufdateien: P0, P2')
    ])
  })

  it('verschwindet auch nicht, wenn der schwerere schon erledigt ist', () => {
    const { findings, warnings } = both(
      { ...lost, state: 'erledigt', commit: 'abc1234' },
      { severity: 'P1', title: 'Bon fehlt' }
    )
    expect(findings).toMatchObject([{ severity: 'P1', title: 'Bon fehlt' }])
    expect(warnings[0]).toContain('P1, P0. Es gilt P1')
    expect(
      both({ ...lost, state: 'erledigt', commit: 'abc1234' }, { severity: 'P1', state: 'erledigt' })
    ).toMatchObject({
      findings: [],
      warnings: []
    })
  })
})

it('trägt die Angaben für den Schnitt mit den Befehlen ein', async () => {
  const { call, read } = workshop({ title: 'Kasse' })
  const free = { verdict: 'frei', commit: 'abc1234' }
  for (const args of [
    ['paket', 'bon', '--teilpruefung', JSON.stringify(free), '--nur-genannt', 'abc1235'],
    ['befund', 'K7', '--schwere', 'P1', '--schon-in-main', 'kasse/09'],
    ['vorhaben', '--schon-in-main', 'Hinweis']
  ])
    expect((await call(args)).exitCode, args.join(' ')).toBe(0)
  expect(read()).toMatchObject({
    packages: [{ cutReview: free, namedOnly: ['abc1235'] }],
    findings: [{ id: 'K7', inMain: 'kasse/09' }],
    inMainFindings: 'Hinweis'
  })
})

it('nennt einen Fehler nur dann schon in main, wenn es jeder sagt, der ihn offen mit einer Schwere nennt', () => {
  const bug = { id: 'K7', package: 'offline', severity: 'P1', title: 'Bon doppelt', owner: 'bau' }
  const inMain = (...parts: object[]) =>
    overview(
      RUN,
      parts.map((one, at) => file(`datei-${at}`, { findings: [one] })),
      { now: NOW }
    ).findings[0]?.inMain
  const marked = { ...bug, inMain: 'kasse/09' }
  expect(inMain(marked, { id: 'K7', state: 'in Arbeit' })).toBe('kasse/09')
  expect(inMain(marked, bug)).toBeUndefined()
  expect(inMain(bug, { id: 'K7', state: 'in Arbeit', inMain: 'kasse/09' })).toBeUndefined()
  expect(inMain(marked, { ...marked, inMain: 'kasse/10' })).toBeUndefined()
})

it('meldet, wenn „schon in main“ nicht zählt, weil es nicht jede Datei mit einer Schwere sagt', () => {
  const bug = { id: 'K7', package: 'offline', severity: 'P1', title: 'Bon doppelt', owner: 'bau' }
  const warnings = (...parts: object[]) =>
    overview(
      RUN,
      parts.map((one, at) => file(at ? 'review' : 'bau', { packages: [{ id: 'offline' }], findings: [one] })),
      { now: NOW }
    ).warnings.filter((text) => text.includes('inMain'))
  const marked = { ...bug, inMain: 'kasse/09' }
  expect(warnings(marked)).toEqual([])
  expect(warnings(bug, { id: 'K7', inMain: 'kasse/09' })).toEqual([
    expect.stringMatching(/^Befund K7: .*ohne Stufe wirkt die Angabe nicht$/)
  ])
  expect(warnings(marked, bug)).toHaveLength(1)
})

it('hält ein Paket nicht auf, wenn der Befund schon in main steckt und das Vorhaben es so vereinbart', () => {
  const pack = { id: 'offline', commit: 'abc1234', review: { verdict: 'frei', commit: 'abc1234' } }
  const findings = [{ id: 'K7', package: 'offline', severity: 'P1', title: 'x', owner: 'bau', inMain: 'kasse/09' }]
  const stage = (more: object, own: object[] = findings) =>
    overview(runOf({ title: 'Kasse', packages: [pack], findings: own, ...more }), [], { now: NOW }).packages[0]?.stage
  expect(stage({ inMainFindings: 'Hinweis' })).toBe('geprüft')
  expect(stage({})).toBe('gebaut')
  expect(
    stage(
      { inMainFindings: 'Hinweis' },
      findings.map((one) => ({ ...one, severity: 'hoch' }))
    )
  ).toBe('gebaut')
})

it('meldet eine Stufe, die es nicht gibt, statt sie zu übergehen', () => {
  const odd = { findings: [{ id: 'K6', severity: 'p0', owner: 'bau' }] }
  expect(overview(RUN, [file('bau', odd)], { now: NOW }).warnings).toEqual(['Befund K6 hat eine unbekannte Stufe: p0'])
})

const both = { packages: [{ id: 'offline' }, { id: 'kasse' }] }
const P0 = { id: 'K1', severity: 'P0', owner: 'bau' }
/** Die Laufdatei mit zwei geprüften Paketen und je Datei ihren Befunden. */
const see = (own: object[], files: Record<string, object[]>) =>
  overview(
    runOf({ title: 'Kasse', summary: { updated }, ...both, findings: own }),
    [
      file('review', {
        packages: both.packages.map((one) => ({ ...one, review: { verdict: 'frei', commit: 'abc1234' } })),
        findings: files['review']
      }),
      file('bau', { packages: both.packages.map((one) => ({ ...one, commit: 'abc1234' })), findings: files['bau'] })
    ],
    { now: NOW }
  )

describe('Dieselbe Kennung in verschiedenen Paketen', () => {
  const [offline, kasse] = [
    { ...P0, package: 'offline', title: 'Datenverlust' },
    { ...P0, package: 'kasse', title: 'Kasse steht' }
  ]
  const several = 'Unter der Kennung K1 stehen Befunde in mehreren Paketen: offline, kasse.'

  it.each([
    ['der spätere', offline, { ...kasse, state: 'erledigt', commit: 'abc1234' }, 'offline'],
    ['der frühere', { ...offline, state: 'erledigt', commit: 'abc1234' }, kasse, 'kasse']
  ])('meint verschiedene Befunde: Ist %s erledigt, bleibt der andere offen', (_, one, two, held) => {
    for (const files of [{ review: [one, two] }, { review: [one], bau: [two] }] as Record<string, object[]>[]) {
      const { packages, findings, summary, warnings } = see([], files)
      expect(findings).toMatchObject([{ package: held }])
      expect(summary.status).toBe('Hakt')
      for (const { id, stage } of packages) expect(stage).toBe(id === held ? 'gebaut' : 'geprüft')
      expect(warnings).toEqual([expect.stringContaining(several)])
    }
  })

  it('zeigt beide, solange beide offen sind, und keinen, wenn beide erledigt sind', () => {
    const open = see([], { review: [offline, kasse], bau: [{ id: 'K1', state: 'in Arbeit' }] })
    expect(open.packages.map(({ hold }) => hold)).toEqual(['Datenverlust (P0, bau)', 'Kasse steht (P0, bau)'])
    expect(open.findings).toMatchObject([{ state: 'in Arbeit' }, { state: 'in Arbeit' }])
    const done = [offline, kasse].map((one) => ({ ...one, state: 'erledigt', commit: 'abc1234' }))
    expect(see([], { review: done })).toMatchObject({ findings: [], warnings: [], summary: { status: 'Läuft' } })
  })

  it('zählt einen schweren ohne Paket für sich, statt ihn einem anderen zuzuschlagen', () => {
    const { findings, warnings } = see([], {
      review: [offline, { ...kasse, severity: 'P2' }, { ...P0, title: 'Lose' }]
    })
    expect(findings.map(({ title }) => title)).toEqual(['Datenverlust', 'Kasse steht', 'Lose'])
    expect(warnings).toContain('Schwerer Befund ohne bekanntes Paket: Lose (P0)')
    expect(warnings[0]).toContain('P0, P2. Er zählt je Paket für sich (offline, kasse)')
  })
})

describe('Erledigt ist ein Befund', () => {
  const lost = { ...P0, package: 'offline', title: 'Datenverlust' }
  const done = { state: 'erledigt', commit: 'abc1234' }
  const unclosed = expect.stringContaining('Befund K1 ist in einer Laufdatei erledigt, in einer anderen nicht')

  it.each([
    ['auch bei verschiedenen Schweren', [{ ...lost, ...done }], { review: [{ ...lost, severity: 'P1', ...done }] }],
    ['bei gleicher Schwere', [{ ...lost, ...done }], { review: [{ ...lost, ...done }] }],
    [
      'wenn nur das Review ihn schließt',
      [],
      { review: [{ ...lost, ...done }], bau: [{ id: 'K1', state: 'geliefert' }] }
    ]
  ] as [string, object[], Record<string, object[]>][])('wenn ihn alle Zuständigen schließen: %s', (_, own, files) => {
    const { findings, summary, warnings, packages } = see(own, files)
    expect([findings, summary.status, warnings, packages[0]?.stage]).toEqual([[], 'Läuft', [], 'geprüft'])
  })

  it.each([
    ['lauf.json', [{ ...lost, ...done }], { review: [lost] }],
    ['dem Bau, der seine Schwere nicht nennt', [], { review: [lost], bau: [{ id: 'K1', ...done }] }]
  ] as [string, object[], Record<string, object[]>][])('nicht allein nach %s, und das steht da', (_, own, files) => {
    const { findings, summary, warnings } = see(own, files)
    expect(findings).toMatchObject([{ title: 'Datenverlust', severity: 'P0' }])
    expect([summary.status, warnings]).toEqual(['Hakt', [unclosed]])
  })

  it('lässt sich mit dem Befehl schließen, wenn das Review ihn schon erledigt nennt', async () => {
    const departments = [{ id: 'review', updated, findings: [{ ...lost, severity: 'P1', ...done }] }]
    const { call } = workshop({
      title: 'K',
      summary: { updated },
      departments,
      packages: both.packages.map((one) => ({ ...one, title: 'Kasse' })),
      findings: [lost]
    })
    expect((await call(['zeigen'])).out).toContain('\nHakt.')
    await call(['befund', 'K1', '--zustand', 'erledigt'])
    expect((await call(['zeigen'])).out).toContain('\nLäuft.')
    expect((await call(['pruefen'])).out).toBe('Alles lesbar, nichts auffällig.')
  })
})

it('meldet zwei Titel unter einer Kennung im selben Paket, denn nur einer ist zu sehen', () => {
  const [one, two] = ['Datenverlust', 'Bon fehlt'].map((title) => ({ ...P0, package: 'offline', title }))
  expect(see([], { review: [one!, two!] }).warnings).toEqual([
    expect.stringContaining('Befund K1 heißt in den Laufdateien verschieden: „Datenverlust“, „Bon fehlt“')
  ])
})

it('sagt, unter welchem Titel ein Befund offen bleibt, den das Review schon geschlossen hat', () => {
  const done = { ...P0, package: 'offline', title: 'Datenverlust', state: 'erledigt', commit: 'abc1234' }
  const own = { id: 'K1', title: 'Bon fehlt', state: 'geliefert' }
  const reason = 'Offen bleibt er trotz „erledigt“, weil ihn eine Laufdatei als „Bon fehlt“ noch nicht erledigt nennt'
  expect(see([], { review: [done], bau: [own] }).warnings).toEqual([expect.stringContaining(reason)])
  const lighter = { ...own, severity: 'P1', package: 'offline', owner: 'bau' }
  expect(see([], { review: [done], bau: [lighter] }).warnings[0]).toContain(reason)
  expect(see([], { review: [done], bau: [{ ...own, state: 'erledigt', commit: 'abc1234' }] })).toMatchObject({
    findings: [],
    warnings: []
  })
  expect(see([], { review: [{ ...done, state: 'offen' }], bau: [own] }).warnings[0]).not.toContain('Offen bleibt er')
})

it('meldet zwei Titel im selben Paket auch, wenn die Kennung noch in einem anderen steht oder die Schweren verschieden sind', () => {
  const [one, two] = ['Datenverlust', 'Bon fehlt'].map((title) => ({ ...P0, package: 'offline', title }))
  const titles = expect.stringContaining('heißt in den Laufdateien verschieden: „Datenverlust“, „Bon fehlt“')
  const other = { ...P0, package: 'kasse', title: 'Kasse steht' }
  const several = see([other], { review: [one!], bau: [two!] })
  expect(several.findings.map((finding) => finding.package)).toEqual(['kasse', 'offline'])
  expect(several.warnings).toEqual([expect.stringContaining('in mehreren Paketen: kasse, offline'), titles])
  expect(see([], { review: [one!], bau: [{ ...two, severity: 'P1' }] }).warnings).toEqual([
    expect.stringContaining('P0, P1. Es gilt P0'),
    titles
  ])
})

describe('Ein beschriebener Befund ohne Schwere', () => {
  const lost = { ...P0, package: 'offline', title: 'Datenverlust' }
  const open = { id: 'K1', package: 'offline', title: 'Bon fehlt', owner: 'bau', state: 'offen' }
  const done = { state: 'erledigt', commit: 'abc1234' }

  it('verschwindet nicht, weil ein anderer unter seiner Kennung erledigt ist, egal in welcher Reihenfolge', () => {
    const closed = [
      { ...lost, ...done },
      { ...lost, title: '', severity: 'P2', ...done }
    ]
    for (const review of [
      [open, ...closed],
      [...closed, open],
      [closed[1]!, open, closed[0]!]
    ]) {
      const { findings, packages, warnings } = see([], { review })
      expect(findings).toMatchObject([{ title: 'Bon fehlt', severity: 'P0' }])
      expect(packages[0]?.stage).toBe('gebaut')
      expect(warnings).not.toEqual([])
    }
  })

  it('verschwindet nicht durch ein „erledigt“ von jemandem, der ihn nicht beschreibt, egal wer zuerst steht', () => {
    const word = { id: 'K1', ...done }
    for (const files of [
      { review: [open], bau: [word] },
      { review: [word], bau: [open] }
    ])
      expect(see([], files).packages[0]).toMatchObject({ stage: 'gebaut', hold: 'Bon fehlt (ohne Stufe, bau)' })
  })

  it('hält nichts mehr auf, wenn nur sein Behebender denselben Titel noch als geliefert führt', () => {
    const files = { review: [{ ...lost, ...done }], bau: [{ ...open, title: 'Datenverlust', state: 'geliefert' }] }
    expect(see([], files)).toMatchObject({ findings: [], warnings: [] })
  })
})

it('nennt den offenen Befund bei seinem Titel, nicht bei dem eines erledigten ohne Schwere', () => {
  const lost = { ...P0, package: 'offline', title: 'Datenverlust' }
  const files = { review: [lost], bau: [{ id: 'K1', title: 'Bon fehlt', state: 'erledigt', commit: 'abc1234' }] }
  expect(see([], files).findings).toMatchObject([{ title: 'Datenverlust', severity: 'P0' }])
  const review = [
    { ...lost, severity: 'P1', title: 'Bon fehlt', state: 'erledigt', commit: 'abc1234' },
    { ...lost, severity: 'P1' }
  ]
  const more = see([{ ...lost, title: '' }], { review })
  expect(more.findings).toMatchObject([{ title: 'Datenverlust', severity: 'P0' }])
})

it('lässt den schweren Befund offen, wenn ihn nur lauf.json erledigt nennt und ein Fachbereich ausdrücklich offen', () => {
  const lost = { ...P0, package: 'offline', title: 'Datenverlust', state: 'erledigt', commit: 'abc1234' }
  const [open, done] = ['offen', 'erledigt'].map((state) => ({ id: 'K1', state }))
  for (const files of [
    { review: [open!], bau: [done!] },
    { review: [done!], bau: [open!] }
  ])
    expect(see([lost], files).summary.status).toBe('Hakt')
  expect(see([lost], { bau: [{ id: 'K1', state: 'geliefert' }], review: [done!] }).findings).toEqual([])
})

it('hält ein Paket mit einem beschriebenen Befund ohne Schwere auf und meldet ihn', () => {
  const { packages, warnings } = see([], {
    review: [{ id: 'K8', package: 'offline', title: 'Bon fehlt', owner: 'bau' }]
  })
  expect(packages[0]).toMatchObject({ stage: 'gebaut', hold: 'Bon fehlt (ohne Stufe, bau)' })
  expect(packages[0]?.holdPrinted).toBe('Bon fehlt (Schwere noch unklar, zuständig: bau)')
  expect(warnings).toEqual(['Befund K8 hat keine Stufe und hält sein Paket auf, bis er eine hat'])
})

describe('Ein Paket in mehreren Dateien', () => {
  it('bleibt begonnen, wenn eine spätere Datei started:false sagt', () => {
    const files = [file('bau', pack({ started: true })), file('merge', pack({ started: false }))]
    expect(overview(RUN, files, { now: NOW }).packages[0]?.stage).toBe('im Bau')
  })
})

describe('Was der Schnitt an einem Urteil nicht glaubt, nennt auch der Leitstand', () => {
  const lost = { ...P0, package: 'offline', title: 'Datenverlust', state: 'erledigt' }
  const [held, free] = [
    { verdict: 'hält', commit: 'abc1234' },
    { verdict: 'frei', commit: 'abc1234' }
  ]
  const judged = (...parts: object[]) =>
    overview(
      RUN,
      parts.map((part, at) => file(`review-${at}`, pack({ commit: 'abc1234', ...part }))),
      { now: NOW }
    )

  it('nennt schwere erledigte Befunde ohne den Commit der Behebung in einem Satz', () => {
    const bare = [lost, { ...lost, id: 'K2', severity: 'P1' }, { ...lost, id: 'K3', severity: 'P2' }]
    expect(see([], { review: bare }).warnings).toEqual([
      expect.stringMatching(/^Erledigt, aber ohne den Commit der Behebung \(commit\): K1, K2\. /)
    ])
    expect(see([], { review: [lost], bau: [{ id: 'K1', commit: 'abc1234' }] }).warnings).toEqual([])
  })

  it('hält ein Paket auf, dessen Teil im Schnitt das Review hält, auch neben einem „frei“', () => {
    expect(judged({ review: free, cutReview: held }).packages[0]).toMatchObject({
      stage: 'gebaut',
      hold: 'die Prüfung hält den Teil auf, der übertragen werden soll'
    })
    expect(judged({ review: free, cutReview: free }).packages[0]).toMatchObject({ stage: 'geprüft', hold: '' })
  })

  it.each(['review', 'cutReview'])(
    'meldet, wenn eine spätere Datei ein „hält“ mit „frei“ überschreibt: %s',
    (field) => {
      const later = { verdict: 'frei', commit: 'abc1235' }
      expect(judged({ [field]: held }, { [field]: later }).warnings).toEqual([
        expect.stringMatching(/^Paket offline: Eine Laufdatei hält abc1234, eine spätere sagt „frei“ für abc1235 \(/)
      ])
      expect(judged({ [field]: later }, { [field]: held }).warnings).toEqual([])
    }
  )
})
