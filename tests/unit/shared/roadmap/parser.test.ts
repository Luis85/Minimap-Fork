/** Das Format der Roadmap (remote-control/570): was dasteht, was fehlt und was nicht stimmt. */
import { describe, expect, it } from 'vitest'
import { decisionOf, readRoadmap, undertakingProblems, type Undertaking } from '@src/shared/roadmap/parser'

const roadmap = `---
title: "Roadmap"
---

# Roadmap

Ein Satz davor.

## Danach

### Suche

**Warum:** Man findet
nichts.
**Fertig, wenn:** Man findet es.

**Entschieden:** 2026-12-24 · Luis85

**Wartet auf:** Die Freigabe des Besitzers.

**Release:** \`0.1.0\`

**Gehört dazu:** \`epic:start\`, \`suche\`, \`ohne:doku\`, #7, \`alle\`, \`bugs\`

## Jetzt

### Paket

**Warum:** Los.

## Bald

### Zählt nicht
`
const known = { epics: new Set(['start']), areas: new Set(['suche', 'doku']) }
const undertaking: Undertaking = {
  ...{ id: 'suche', repeated: false },
  ...{ title: 'Suche', horizon: 'now', why: 'Finden.', doneWhen: 'Da.', decided: '', waitsFor: '', release: '' },
  references: []
}

describe('Lesen', () => {
  it('nimmt jedes Feld und jeden Verweis, in der Folge der Datei', () => {
    const { undertakings, unknownSections } = readRoadmap(roadmap)
    expect(undertakings[0]).toEqual({
      id: 'suche',
      repeated: false,
      title: 'Suche',
      horizon: 'next',
      why: 'Man findet nichts.',
      doneWhen: 'Man findet es.',
      decided: '2026-12-24 · Luis85',
      waitsFor: 'Die Freigabe des Besitzers.',
      release: '0.1.0',
      references: [
        { kind: 'epic', id: 'start' },
        { kind: 'area', id: 'suche' },
        { kind: 'without', id: 'doku' },
        { kind: 'pull-request', number: 7 },
        { kind: 'all' },
        { kind: 'bugs' }
      ]
    })
    expect(undertakings.map(({ title, horizon }) => [title, horizon])).toEqual([
      ['Suche', 'next'],
      ['Paket', 'now']
    ])
    expect(unknownSections).toEqual(['Bald'])
  })

  it('lässt „Wartet auf“ und „Release“ leer, wenn sie fehlen, und errät nichts aus dem Titel', () => {
    const [, paket] = readRoadmap(roadmap.replace('### Paket', '### Erstes Release 0.1.0')).undertakings
    expect(paket).toMatchObject({ title: 'Erstes Release 0.1.0', waitsFor: '', release: '', references: [] })
  })

  it('macht aus jedem Text eine Roadmap, auch aus einem leeren und einem mit CRLF', () => {
    expect(readRoadmap('')).toEqual({ undertakings: [], unknownSections: [] })
    expect(readRoadmap(roadmap.replace(/\n/g, '\r\n'))).toEqual(readRoadmap(roadmap))
  })
})

describe('Kennung', () => {
  const idsOf = (...titles: string[]) =>
    readRoadmap(`## Jetzt\n\n${titles.map((title) => `### ${title}\n`).join('\n')}`).undertakings.map(({ id }) => id)

  it('kommt aus dem Titel und bleibt, wenn das Vorhaben den Platz wechselt', () => {
    expect(idsOf('Suche', 'Paket')).toEqual(['suche', 'paket'])
    expect(idsOf('Paket', 'Suche')).toEqual(['paket', 'suche'])
  })

  it('ist auch bei gleichen Titeln eindeutig, selbst wenn ein anderer schon so heißt', () => {
    expect(idsOf('Suche', 'suche', 'Suche', 'Suche-2')).toEqual(['suche', 'suche-3', 'suche-4', 'suche-2'])
  })

  it('der zweite gleiche Titel ist ein Fehler des zweiten Vorhabens', () => {
    const [first, second] = readRoadmap('## Jetzt\n\n### Suche\n\n### SUCHE\n').undertakings
    const kinds = (one: Undertaking | undefined) => one && undertakingProblems(one, known).map(({ kind }) => kind)
    expect(kinds(first)).not.toContain('title-repeated')
    expect(kinds(second)).toContain('title-repeated')
  })
})

it('liest eine unmögliche Nummer eines Pull Requests nicht als Zahl', () => {
  const [one] = readRoadmap(`## Jetzt\n\n### A\n\n**Gehört dazu:** #${'9'.repeat(400)}\n`).undertakings
  expect(one?.references).toEqual([{ kind: 'area', id: `#${'9'.repeat(400)}` }])
})

describe('Entscheidung', () => {
  it.each([
    ['2026-12-24 · Luis85', { kind: 'decided', on: '2026-12-24', by: 'Luis85' }],
    ['', { kind: 'proposed' }],
    ['2026-12-24', { kind: 'unreadable' }],
    ['2026-13-40 · Luis85', { kind: 'unreadable' }]
  ])('„%s“', (decided, decision) => {
    expect(decisionOf({ decided })).toEqual(decision)
  })
})

describe('Fehler eines Vorhabens', () => {
  it('gibt es ohne Fehler keine', () => {
    expect(undertakingProblems({ ...undertaking, release: '0.1.0', decided: '2026-12-24 · a' }, known)).toEqual([])
  })

  it('nennt jeden mit seinem Wert', () => {
    const broken: Undertaking = {
      ...undertaking,
      ...{ title: '', why: '', doneWhen: '', decided: 'gestern', release: 'bald' },
      references: [
        { kind: 'epic', id: 'x' },
        { kind: 'area', id: 'y' },
        { kind: 'without', id: 'z' }
      ]
    }
    expect(undertakingProblems(broken, known)).toEqual([
      { kind: 'title-missing' },
      { kind: 'why-missing' },
      { kind: 'done-when-missing' },
      { kind: 'decision-unreadable', value: 'gestern' },
      { kind: 'epic-unknown', value: 'x' },
      { kind: 'area-unknown', value: 'y' },
      { kind: 'area-unknown', value: 'z' },
      { kind: 'release-invalid', value: 'bald' }
    ])
  })

  it('verlangt unter „Nicht“ kein „Fertig, wenn“ und prüft ohne Board keine Verweise', () => {
    const excluded: Undertaking = {
      ...undertaking,
      horizon: 'not',
      doneWhen: '',
      references: [{ kind: 'epic', id: 'x' }]
    }
    expect(undertakingProblems(excluded, undefined)).toEqual([])
  })
})
