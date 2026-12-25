// Kennzahlen, Schwellen, Gesundheit und Engpass aus erfundenen Schnappschüssen.
import { describe, expect, it } from 'vitest'
import type { Process } from '@scripts/leitstand/prozess.ts'
import type { MetricId } from '@scripts/leitstand/prozess-gesundheit.ts'
import { LIMITS, limitsFrom, wordAbove, wordFor, worst } from '@scripts/leitstand/prozess-schwellen.ts'
import { spreadOf } from '@scripts/leitstand/prozess-spuren.ts'
import {
  at,
  BUILD,
  BUILD_KEY,
  building,
  commit,
  delivered,
  example,
  processIn,
  released,
  reviewed,
  shot
} from './prozess.testutil.ts'

const HOUR = 3_600_000
/** Schnappschüsse um diese Stunden, je mit diesen Paketen. */
const packs = (...states: [number, object[]][]) => states.map(([hour, packages]) => shot(hour, { packages }))
const inStage = (process: Process, stage: string) => {
  const { waiting, entered, left, dwell, unknownStart } = process.stages.find((one) => one.stage === stage)!.spot
  const since = waiting.map((one) => `${one.id}${one.atLeast ? ' mindestens' : ''} ${(process.now - one.since) / HOUR}`)
  return { waiting: since, entered, left, dwell: dwell.values.map((ms) => ms / HOUR), unknownStart }
}
const metric = (process: Process, id: MetricId) => {
  const { word, doubt } = process.metrics.find((one) => one.id === id)!
  return doubt ? `${word}: ${doubt}` : word
}
const question = (id: string, part: object = { blocks: 'alles' }) => ({ id, text: `Frage ${id}?`, ...part })

describe('Was in einer Stufe liegt', () => {
  it('trägt die Zeit seiner Ankunft, was vor der Beobachtung da war ein „mindestens“', () => {
    const lead = packs(
      [1, [building('alt')]],
      [3, [building('alt'), building('neu')]],
      [5, [delivered('alt'), building('neu')]]
    )
    const process = processIn({ now: at(6), lead })
    expect(inStage(process, 'im Bau')).toEqual({ waiting: ['neu 3'], entered: 1, left: 1, dwell: [], unknownStart: 1 })
    expect(inStage(process, 'gebaut')).toMatchObject({ waiting: ['alt 1'], entered: 1, left: 0 })
    expect(inStage(processIn({ now: at(2), lead: lead.slice(0, 1) }), 'im Bau').waiting).toEqual(['alt mindestens 1'])
  })

  it('trägt nur ein „mindestens“, wenn es erst mit einer nachgereichten Datei zu sehen war', () => {
    const lead = [shot(0, {}), shot(3, { departments: [{ id: 'bau', ...BUILD }] })]
    const files = { [BUILD_KEY]: [{ at: at(1), content: { updated: at(1), packages: [building('a')] } }] }
    expect(inStage(processIn({ now: at(5), lead, files }), 'im Bau')).toMatchObject({
      waiting: ['a mindestens 2'],
      entered: 0
    })
    // Wer vorher anderswo stand, ist trotzdem angekommen; nur wann genau, ist unbekannt.
    const known = [shot(0, { packages: [{ id: 'a' }] }), ...lead.slice(1)]
    expect(inStage(processIn({ now: at(5), lead: known, files }), 'im Bau')).toMatchObject({
      waiting: ['a mindestens 2'],
      entered: 1
    })
  })

  it('kommt nicht neu an, wenn es in einem Schnappschuss nur kurz fehlt', () => {
    const lead = packs([1, []], [2, [building('a')]], [3, []], [4, [building('a')]])
    expect(inStage(processIn({ now: at(5), lead }), 'im Bau')).toMatchObject({ waiting: ['a 3'], entered: 1, left: 0 })
  })

  it('wartet nicht mehr, wenn es am Ende ganz verschwunden ist, und zählt auch nicht als Abgang', () => {
    const lead = packs([1, []], [2, [building('a')]], [3, []])
    expect(inStage(processIn({ now: at(5), lead }), 'im Bau')).toMatchObject({ waiting: [], left: 0 })
  })

  it('zählt Zu- und Abgang nur in den letzten vier Stunden, die Verweildauer immer', () => {
    const lead = packs(
      [0, []],
      [1, [building('a')]],
      [3, [delivered('a'), building('b')]],
      [9, [delivered('a'), delivered('b')]]
    )
    const { entered, left, dwell } = inStage(processIn({ now: at(10), lead }), 'im Bau')
    expect({ entered, left, dwell }).toEqual({ entered: 0, left: 1, dwell: [2, 6] })
  })

  it('gilt mit dem jetzigen Stand, auch wenn der noch in keinem Commit steht', () => {
    const lead = packs([1, []], [2, [building('a')]])
    const process = processIn({ now: at(5), lead, current: { title: 'Kasse', packages: [delivered('a')] } })
    expect(inStage(process, 'gebaut').waiting).toEqual(['a 0'])
    expect(process.moments).toBe(2)
  })
})

describe('Nacharbeit', () => {
  const rounds = (...states: object[]) =>
    processIn({ now: at(9), lead: packs(...states.map((one, hour): [number, object[]] => [hour, [one]])) }).rework
      .rounds

  it('zählt einen neuen Commit nach einem Urteil', () => {
    expect(rounds(delivered('a'), reviewed('a', 1, 'hält'), reviewed('a', 2, 'hält', 1), reviewed('a', 2))).toBe(1)
    expect(rounds(delivered('a'), reviewed('a', 2, 'hält', 1))).toBe(1)
  })
  it('zählt einen neuen Commit ohne Urteil über den alten nicht', () => {
    expect(rounds(delivered('a'), delivered('a', 2), reviewed('a', 2))).toBe(0)
    expect(rounds(delivered('a'), delivered('a', 2), reviewed('a', 2, 'hält', 1))).toBe(0)
  })
  it('zählt den Rückfall einer Stufe', () => {
    expect(rounds(reviewed('a'), building('a'), reviewed('a'))).toBe(1)
    expect(rounds(released('a'), reviewed('a', 1, 'hält'), released('a'))).toBe(1)
  })
  it('zählt Rückfall und den Commit, der ihn behebt, als eine Runde, den nächsten Anlass wieder', () => {
    const fallen = reviewed('a', 1, 'hält')
    expect(rounds(reviewed('a'), fallen, reviewed('a', 2, 'hält', 1), reviewed('a', 2))).toBe(1)
    expect(rounds(reviewed('a'), fallen, delivered('a', 2), reviewed('a', 2), reviewed('a', 3, 'frei', 2))).toBe(2)
  })
  it('trennt, was ein Befund oder Urteil zurückwarf, vom neuen Stand nach bestandener Prüfung', () => {
    const held = (...states: object[]) =>
      processIn({ now: at(9), lead: packs(...states.map((one, hour): [number, object[]] => [hour, [one]])) }).rework
        .held
    expect(held(reviewed('a'), delivered('a', 2), reviewed('a', 2))).toBe(0)
    expect(held(reviewed('a', 1, 'hält'), delivered('a', 2))).toBe(1)
    expect(held(delivered('a'), reviewed('a', 2, 'hält', 1))).toBe(1)
    expect(held(reviewed('a'), reviewed('a', 1, 'hält'), delivered('a', 2))).toBe(1)
    const refused = { ...released('a'), release: { commit: commit(1), ux: 'nicht frei' } }
    expect(held(reviewed('a'), refused, delivered('a', 2))).toBe(1)
  })
  it('sieht denselben Commit in kurzer und langer Schreibweise als denselben', () => {
    const long = { ...reviewed('a'), commit: `${commit(1)}99` }
    expect(rounds(reviewed('a'), long)).toBe(0)
  })
  it('nennt das Paket in Arbeit mit den meisten Runden wegen eines Befunds, bei Gleichstand nach Kennung', () => {
    const lead = packs(
      [1, [reviewed('b', 1, 'hält'), reviewed('a', 1, 'hält'), reviewed('c', 1, 'hält')]],
      [2, [delivered('b', 2), delivered('a', 2), delivered('c', 2)]],
      [3, [delivered('b', 2), delivered('a', 2), { ...released('c', 2), delivered: commit(2) }]]
    )
    expect(processIn({ now: at(4), lead }).rework).toMatchObject({ rounds: 3, most: { id: 'a', held: 1 } })
  })
  it('richtet das Wort nicht nach neuen Ständen, die auf eine bestandene Prüfung folgen', () => {
    const passed = [1, 2, 3, 4, 5, 6].map((n): [number, object[]] => [n, [reviewed('a', n)]])
    const process = processIn({ now: at(7), lead: packs([0, []], ...passed) })
    expect(process.rework).toMatchObject({ rounds: 5, held: 0, most: undefined })
    expect(metric(process, 'rework')).toBe('läuft')
  })
})

describe('Durchlaufzeit', () => {
  it('geht vom Baubeginn bis zum letzten Mal geprüft, mit der Nacharbeit dazwischen', () => {
    const lead = packs(
      [0, [reviewed('alt')]],
      [1, [building('a'), building('alt')]],
      [3, [reviewed('a'), reviewed('alt')]],
      [4, [reviewed('a', 2, 'hält', 1), reviewed('alt')]],
      [7, [released('a', 2), reviewed('alt')]]
    )
    const { checked, released: free } = processIn({ now: at(8), lead }).lead
    expect(checked).toEqual({ values: [2 * HOUR, 6 * HOUR], unknownStart: 0 })
    expect(free).toEqual({ values: [6 * HOUR], unknownStart: 0 })
  })
  it('zählt kein Paket, das gerade zurückmusste, und nennt die ohne sichtbaren Baubeginn', () => {
    const lead = packs(
      [0, [building('frueh')]],
      [1, [building('frueh'), building('a')]],
      [2, [reviewed('frueh'), reviewed('a')]],
      [3, [reviewed('frueh'), delivered('a', 2)]]
    )
    expect(processIn({ now: at(4), lead }).lead.checked).toEqual({ values: [], unknownStart: 1 })
  })
  it('hat erst ab drei Werten einen Median', () => {
    expect(spreadOf([3, 1])).toEqual({ values: [1, 3] })
    expect(spreadOf([9, 1, 3])).toEqual({ values: [1, 3, 9], median: 3 })
    expect(spreadOf([9, 1, 3, 5])).toEqual({ values: [1, 3, 5, 9], median: 4 })
  })
})

describe('Befunde und Fragen', () => {
  const finding = (id: string, severity: string, state: string) => ({ id, severity, state })

  it('teilt Befunde nach Zustand, und wieder geöffnet zählt neu', () => {
    const states = (...findings: object[]) => ({ findings })
    const lead = [
      shot(1, states(finding('A', 'P1', 'offen'))),
      shot(2, states(finding('A', 'P1', 'erledigt'), finding('B', 'P0', 'in Arbeit'))),
      shot(3, states(finding('A', 'P1', 'offen'), finding('B', 'P0', 'geliefert'), finding('C', 'P2', 'erledigt')))
    ]
    const { all, delivered: rechecks, done, p0, p1 } = processIn({ now: at(5), lead }).findings
    expect([all.waiting.length, all.entered, all.left, rechecks.waiting.length, done]).toEqual([2, 2, 1, 1, 1])
    expect(p0.waiting).toEqual([{ id: 'B', since: Date.parse(at(2)), atLeast: false }])
    expect(p1.waiting).toEqual([{ id: 'A', since: Date.parse(at(3)), atLeast: false }])
  })

  it('misst das Warten auf den Nutzer nur, solange eine Frage etwas aufhält', () => {
    const lead = [
      shot(1, { questions: [question('a', {}), question('b')] }),
      shot(2, { questions: [question('a'), question('b'), question('c')] }),
      shot(5, { questions: [question('a', { blocks: 'x', answer: 'Ja' }), question('b')] })
    ]
    const { user } = processIn({ now: at(6), lead }).waits
    // „c“ verschwand ohne Antwort: Sie wartet nicht mehr, und eine Antwortzeit gibt es nicht.
    expect(user.waiting).toEqual([{ id: 'b', since: Date.parse(at(1)), atLeast: true }])
    expect(user.dwell.values).toEqual([3 * HOUR])
  })

  it('erkennt die Antwort auch unter anderer Kennung am Wortlaut', () => {
    const lead = [
      shot(1, {}),
      shot(2, { questions: [{ text: 'Darf das?', blocks: 'x' }] }),
      shot(3, { questions: [{ id: 'neu', text: 'Darf das?', answer: 'Ja' }] })
    ]
    expect(processIn({ now: at(4), lead }).waits.user.dwell.values).toEqual([HOUR])
  })
})

describe('Fachbereiche', () => {
  const voices = (state: object, pace?: string) => {
    const departments = [
      { id: 'bau', ...BUILD },
      { id: 'review', updated: at(0), state: 'arbeitet' }
    ]
    const files = { [BUILD_KEY]: [{ at: at(1), content: { updated: at(1), ...state } }] }
    return processIn({ now: at(8), lead: [shot(1, { departments, ...(pace && { pace }) })], files })
  }
  it('sind still nach ihrer eigenen Meldung; ohne eigene Datei meldet niemand selbst', () => {
    const process = voices({ state: 'arbeitet' })
    expect(process.departments).toEqual([
      { title: 'bau', kind: 'reports', age: 7 * HOUR },
      { title: 'review', kind: 'told' }
    ])
    expect(metric(process, 'departments')).toBe('steht')
    expect(process.health.because).not.toContain('departments')
  })
  it('schweigen mit Recht, wenn sie fertig sind oder auf Wunsch anhalten', () => {
    expect(metric(voices({ state: 'fertig' }), 'departments')).toBe('läuft')
    expect(voices({ state: 'angehalten' }, 'anhalten')).toMatchObject({
      paused: true,
      departments: [{ kind: 'rests' }, {}]
    })
    expect(voices({ state: 'angehalten' }, 'weiter').departments[0]).toMatchObject({ kind: 'reports' })
  })
  it('sind nicht krank, wenn es keine Aussage gibt', () => {
    expect(metric(processIn({ now: at(2), lead: [shot(1, {})] }), 'departments')).toBe(
      'noch keine Aussage: none-reporting'
    )
    const lead = [shot(1, { departments: [{ id: 'bau', ...BUILD }] })]
    expect(metric(processIn({ now: at(2), lead }), 'departments')).toBe('noch keine Aussage: unreadable-report')
  })
})

describe('Schwellen', () => {
  it('machen aus einem Wert ein Wort, genau auf der Grenze das schlechtere', () => {
    expect([1.9, 2, 7.9, 8].map((hours) => wordFor(hours, LIMITS.review))).toEqual([
      'läuft',
      'stockt',
      'stockt',
      'steht'
    ])
    expect([4, 5, 8, 9].map((n) => wordAbove(n, { slow: 4, stop: 8 }))).toEqual(['läuft', 'stockt', 'stockt', 'steht'])
  })
  it('sind je Vorhaben änderbar; was nicht passt, wird genannt und gilt nicht', () => {
    const { limits, ignored } = limitsFrom({
      build: { slow: 1, stop: 2 },
      user: { slow: 9, stop: 2 },
      bau: { slow: 1, stop: 2 },
      fix: 3
    })
    expect(limits.build).toEqual({ slow: 1, stop: 2 })
    expect(limits.user).toBe(LIMITS.user)
    expect(ignored).toEqual(['user', 'bau', 'fix'])
    expect(limitsFrom([]).ignored).toEqual(['processLimits'])
    const lead = [shot(0, {}), shot(1, { packages: [building('a')], processLimits: { build: { slow: 1, stop: 2 } } })]
    expect(metric(processIn({ now: at(4), lead }), 'build')).toBe('steht')
  })
  it('nehmen das schlechteste belegte Wort', () => {
    expect(worst(['läuft', 'noch keine Aussage', 'stockt', 'läuft'])).toBe('stockt')
    expect(worst(['noch keine Aussage'])).toBe('noch keine Aussage')
  })
  it('zählen ungeprüfte Pakete gegen die erlaubte Zahl', () => {
    const four = [1, 2, 3, 4].map((n) => delivered(`p${n}`))
    const word = (packages: object[], maxUnreviewed: number) =>
      metric(processIn({ now: at(2), lead: [shot(0, {}), shot(1, { packages, maxUnreviewed })] }), 'review')
    expect([word(four, 4), word(four, 3), word(four, 2), word(four, 1), word([], 0), word(four, 0)]).toEqual([
      'läuft',
      'stockt',
      'stockt',
      'steht',
      'läuft',
      'steht'
    ])
  })
})

describe('Gesundheit', () => {
  it('sagt nichts über etwas, das seit vor der Beobachtung wartet, bis die Schwelle erreicht ist', () => {
    const lead = packs([0, [building('a')]])
    const early = processIn({ now: at(5), lead })
    expect(metric(early, 'build')).toBe('noch keine Aussage: before-start')
    expect(early.health).toMatchObject({ word: 'noch keine Aussage', because: [], open: ['build'] })
    expect(processIn({ now: at(6), lead }).health).toMatchObject({ word: 'stockt', because: ['build'], open: [] })
  })
  it('läuft, wenn etwas belegt fließt, und nennt, was noch offen ist', () => {
    const lead = packs([0, [building('a')]], [1, [building('a'), delivered('b')]])
    expect(processIn({ now: at(2), lead }).health).toMatchObject({ word: 'läuft', because: [], open: ['build'] })
  })
  it('richtet sich nicht nach Kennzahlen, die nichts aufhalten', () => {
    const states = [1, 2, 3, 4, 5, 6].map((n): [number, object[]] => [
      n / 10,
      [reviewed('a', n, 'hält', Math.max(1, n - 1))]
    ])
    const process = processIn({ now: at(1), lead: packs([0, []], ...states) })
    expect(metric(process, 'rework')).toBe('steht')
    expect(process.health.word).toBe('läuft')
  })
  it('ist nicht „läuft“, nur weil nichts in Arbeit ist', () => {
    const idle = packs([0, [{ id: 'a' }]], [1, [{ id: 'a' }, { ...released('b'), delivered: commit(1) }]])
    expect(processIn({ now: at(2), lead: idle }).health).toMatchObject({ word: 'noch keine Aussage', doubt: 'idle' })
  })
  it('ist nicht „läuft“, wenn sich zu lange in keiner Laufdatei etwas ändert', () => {
    const lead = packs([0, []], [1, [building('a')]])
    expect(processIn({ now: at(3), lead }).health).toMatchObject({ word: 'läuft', doubt: undefined })
    expect(processIn({ now: at(3.1), lead }).health).toMatchObject({ word: 'noch keine Aussage', doubt: 'quiet' })
    expect(processIn({ now: at(7), lead }).health).toMatchObject({ word: 'stockt', doubt: undefined })
  })
  it('nennt, wer zu lange still ist, ohne darum krank zu sein', () => {
    const departments = [{ id: 'bau', title: 'Bau ghp_0123456789abcdefghijABCDEFGHIJ012345', ...BUILD }]
    const files = { [BUILD_KEY]: [{ at: at(0), content: { updated: at(0) } }] }
    const lead = [shot(0, { departments }), shot(3, { departments, packages: [building('a')] })]
    const { health } = processIn({ now: at(4), lead, files })
    expect(health).toMatchObject({ word: 'läuft', silent: [expect.stringMatching(/^Bau /u)] })
    expect(health.silent[0]).not.toContain('0123456789')
  })
  it('kennt ohne Verlauf, was jetzt ist, aber keine Dauer', () => {
    const process = processIn({ now: at(9), lead: [], current: { title: 'Kasse', packages: [building('a')] } })
    expect(process).toMatchObject({ start: undefined, moments: 0, bottleneck: { kind: 'few-data' } })
    expect(inStage(process, 'im Bau').waiting).toEqual(['a mindestens 0'])
    expect(metric(process, 'build')).toBe('noch keine Aussage: no-history')
    expect(metric(process, 'rework')).toBe('noch keine Aussage: no-history')
  })
})

describe('Engpass', () => {
  const neck = (now: number, lead: ReturnType<typeof packs>) => {
    const { bottleneck } = processIn({ now: at(now), lead })
    return bottleneck.kind === 'found'
      ? `${bottleneck.at} ${bottleneck.count} ${bottleneck.total / HOUR}`
      : bottleneck.kind
  }
  it('ist, wo zusammen am längsten gewartet wird', () => {
    const lead = packs([0, []], [1, [reviewed('a')]], [3, [reviewed('a'), delivered('b'), delivered('c')]])
    expect(neck(4.5, lead)).toBe('release 1 3.5')
    expect(neck(6, lead)).toBe('review 2 6')
  })
  it('bleibt bei Gleichstand fest: das Ältere, sonst die Stelle näher am Ende', () => {
    expect(neck(4, packs([0, []], [1, []], [2, [delivered('b'), reviewed('c')]]))).toBe('release 1 2')
    expect(neck(5, packs([0, []], [1, [delivered('a')]], [3, [delivered('a'), reviewed('b'), reviewed('c')]]))).toBe(
      'review 1 4'
    )
  })
  it('ist nicht der Bau, solange dort nur gearbeitet wird; danach zählt, was darüber hinausgeht', () => {
    const many = [1, 2, 3, 4, 5, 6, 7, 8].map((n) => building(`p${n}`))
    const lead = packs([0, []], [1, many], [2, [...many, delivered('b')]])
    expect(neck(2.9, lead)).toBe('none')
    expect(neck(6, lead)).toBe('review 1 4')
    expect(neck(8, lead)).toBe('build 8 8')
  })
  it('kann der Nutzer sein', () => {
    const lead = [
      shot(0, {}),
      shot(1, { packages: [building('a')], questions: [question('q'), question('r')] }),
      shot(2, { packages: [building('a')], questions: [question('q'), question('r'), question('egal', {})] })
    ]
    expect(neck(4, lead)).toBe('user 2 6')
  })
  it('ist keiner, wo so viel geht wie kommt, wo nichts lange wartet und wo nichts wartet', () => {
    const gone = { ...released('x'), delivered: commit(1) }
    const steady = packs([0, [delivered('x')]], [1, [delivered('x'), delivered('a')]], [2, [gone, delivered('a')]])
    expect(neck(5, steady)).toBe('none')
    expect(neck(5, steady.slice(0, 2).concat(packs([2, [delivered('x'), delivered('a')]])))).toBe('review 2 9')
    expect(neck(5, packs([0, []], [1, []], [4.5, [delivered('a')]]))).toBe('none')
    expect(neck(5, packs([0, []], [1, []], [2, []]))).toBe('none')
  })
  it('braucht drei Zeitpunkte und eine Stunde Beobachtung', () => {
    const lead = packs([0, []], [0.1, [delivered('a')]], [0.2, [delivered('a'), delivered('b')]])
    expect(neck(0.9, lead)).toBe('few-data')
    expect(neck(3, lead.slice(0, 2))).toBe('few-data')
    expect(neck(3, lead)).toBe('review 2 5.7')
  })
  it('ist die Behebung, wenn das Urteil da ist und das Paket hält', () => {
    expect(neck(5, packs([0, []], [1, [reviewed('a', 1, 'hält')]], [2, [reviewed('a', 1, 'hält')]]))).toBe('fix 1 4')
  })
})

it('Das Beispiel rechnet sich aus beiden Fachbereichen und den Schnappschüssen dazwischen', () => {
  const process = processIn(example())
  expect(process.health).toMatchObject({ word: 'stockt', because: ['user', 'review', 'severe', 'transfer'], open: [] })
  expect(process.bottleneck).toMatchObject({ kind: 'found', at: 'review', count: 3, oldest: { id: 'bericht' } })
  expect(process.rework.rounds).toBe(3)
})
