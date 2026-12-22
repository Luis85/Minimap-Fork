// Die Spur eines Plans (`npm run wertstrom:spur`): Anforderungen, Tickets, Belege und Gates an kleinen Beispielen.
import { describe, expect, it } from 'vitest'
import { readPlan, readTicket, report, trace } from '../../../scripts/lib/wertstrom.mjs'

const PLAN = '.scratch/demo/specs/suche.md'
const plan = `# Suche

## Problem

Nutzer finden Tickets nicht. Quelle: Interview 3

## Hypothese

Wir glauben, dass eine Suche hilft.

## Ziel

unbekannt

## Anforderungen

- **A1** · muss · Findet nach Titel · Quelle: Interview 3
- **A2** · soll · Findet nach Text · Quelle: <…>
- **A3** · muss · Merkt den Suchtext · Quelle: ADR 12
- ~~**A4** · muss · Sucht im Netz~~ · entfallen 01.12.2026: zu groß

\`\`\`markdown
- **A9** · muss · Beispiel im Codeblock
\`\`\`

## Gates

| Gate | Datum | Urteil | Wer | Beleg |
| --- | --- | --- | --- | --- |
| G1 | 2026-12-01 | nicht erfüllt | lm | Befund 2 |
| G1 | 2026-12-02 | erfüllt | lm | Interview 3 |
| G4 | 2026-12-02 | übersprungen | lm | |
`
const ticket = (extra: string, status = 'ready-for-agent') => `# 01: Suche

**Status:** ${status}

Plan: [Suche](../specs/suche.md) · Entscheidung 1

${extra}

## Comments

- [x] Kein Kriterium
`

const run = (...files: string[]) =>
  trace(
    readPlan(plan),
    PLAN,
    files.map((text, i) => readTicket(text, `.scratch/demo/issues/0${i + 1}-x.md`))
  )

describe('Spur eines Plans', () => {
  it('liest Anforderungen mit Rang, Quelle und Streichung und übergeht Codeblöcke', () => {
    expect(readPlan(plan).requirements).toEqual([
      { id: 'A1', dropped: false, priority: 'muss', sourced: true },
      { id: 'A2', dropped: false, priority: 'soll', sourced: false },
      { id: 'A3', dropped: false, priority: 'muss', sourced: true },
      { id: 'A4', dropped: true, priority: 'muss', sourced: false }
    ])
  })

  it('nimmt je Gate die letzte Zeile und meldet ein übersprungenes ohne Grund', () => {
    const { gates, gaps } = run()
    expect(gates.map((g) => [g.id, g.verdict])).toEqual([
      ['G1', 'erfüllt'],
      ['G4', 'übersprungen']
    ])
    expect(gaps.filter((g) => g.kind === 'gate')).toEqual([
      { kind: 'gate', where: 'G4', text: 'übersprungen ohne Grund' }
    ])
  })

  it('zählt Belege statt Häkchen', () => {
    const { requirements, coverage, gaps } = run(
      ticket('**Anforderungen:** A1\n\n- [x] Findet\n  - Beleg: test · grün · abc1234\n- [x] Schnell\n- [ ] Leer')
    )
    expect(requirements[0]).toMatchObject({ criteria: 3, proven: 1 })
    expect(coverage).toEqual({ requirements: { total: 3, withTicket: 1 }, criteria: { total: 3, proven: 1 } })
    expect(gaps.filter((g) => g.kind === 'beleg').map((g) => g.text)).toEqual(['ohne Beleg: Schnell'])
  })

  it('verlangt in einem geschlossenen Ticket jeden Beleg', () => {
    const { gaps } = run(ticket('**Anforderungen:** A1\n\n- [ ] Offen', 'resolved'))
    expect(gaps).toContainEqual({ kind: 'beleg', where: '.scratch/demo/issues/01-x.md', text: 'ohne Beleg: Offen' })
  })

  it('nennt Muss-Anforderungen ohne Ticket, fremde, gestrichene und fehlende Bezüge', () => {
    const { gaps } = run(ticket('**Anforderungen:** A1, A4, A7\n\n- [ ] K'), ticket('- [ ] K'))
    const texts = gaps.map((g) => `${g.kind} ${g.text}`)
    expect(texts).toEqual(
      expect.arrayContaining([
        'ticket hat kein Ticket',
        'gestrichen nennt die gestrichene A4',
        'unbekannt nennt A7, die der Plan nicht kennt',
        'ohneBezug nennt keine Anforderung',
        'abschnitt Ziel fehlt'
      ])
    )
    expect(gaps.filter((g) => g.kind === 'ticket').map((g) => g.where)).toEqual(['A3'])
  })

  it('übergeht Tickets anderer Pläne und verworfene', () => {
    const other = ticket('**Anforderungen:** A1\n\n- [ ] K').replace('suche.md', 'anderes.md')
    expect(run(other, ticket('**Anforderungen:** A1\n\n- [ ] K', 'wontfix')).coverage.requirements.withTicket).toBe(0)
  })

  it('schreibt einen lesbaren Bericht', () => {
    const text = report(run(ticket('**Anforderungen:** A1\n\n- [x] K\n  - Beleg: test · grün · abc1234')))
    expect(text).toContain('| A1 | muss | demo/01-x | 1 von 1 |')
    expect(text).toContain('Kriterien mit Beleg: 1 von 1')
    expect(text).toMatch(/## \d+ Lücken/u)
  })
})
