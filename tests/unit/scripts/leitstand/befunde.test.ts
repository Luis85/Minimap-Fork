// Derselbe Befund in mehreren Laufdateien: Keine Angabe geht verloren, und ein schwerer verschwindet nie still.
import { describe, expect, it } from 'vitest'
import { overview } from '@scripts/leitstand/rechnen.ts'
import { file, NOW, runOf, updated } from './leitstand.testutil.ts'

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
    [lost, { severity: 'P2', title: 'Tippfehler', package: 'weg', state: 'erledigt' }],
    [
      { ...lost, id: 'F1', severity: 'P2', title: 'Tippfehler', state: 'erledigt' },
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
    const { findings, warnings } = both({ ...lost, state: 'erledigt' }, { severity: 'P1', title: 'Bon fehlt' })
    expect(findings).toMatchObject([{ severity: 'P1', title: 'Bon fehlt' }])
    expect(warnings[0]).toContain('P1, P0. Es gilt P1')
    expect(both({ ...lost, state: 'erledigt' }, { severity: 'P1', state: 'erledigt' })).toMatchObject({
      findings: [],
      warnings: []
    })
  })
})

it('meldet eine Stufe, die es nicht gibt, statt sie zu übergehen', () => {
  const odd = { findings: [{ id: 'K6', severity: 'p0', owner: 'bau' }] }
  expect(overview(RUN, [file('bau', odd)], { now: NOW }).warnings).toEqual(['Befund K6 hat eine unbekannte Stufe: p0'])
})
