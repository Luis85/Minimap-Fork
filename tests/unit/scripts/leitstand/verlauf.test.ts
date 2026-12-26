// Der Verlauf aus Schnappschüssen: welcher Stand wann galt und was am Verlauf fehlt.
import { describe, expect, it } from 'vitest'
import { at, BUILD, BUILD_KEY, building, courseIn, delivered, type Scene, shot } from './prozess.testutil.ts'

const now = at(12)
const WITH_BUILD = { departments: [{ id: 'bau', ...BUILD }] }
const report = (hour: number, packages: object[]) => ({ at: at(hour), content: { updated: at(hour), packages } })
/** Je Zeitpunkt die Uhrzeit und die Pakete aus `lauf.json` und aus der Datei des Baus. */
const seen = (scene: Scene) =>
  courseIn(scene).moments.map(({ at: time, run, departments }) => [
    new Date(time).toISOString().slice(11, 16),
    run.packages.map(({ id }) => id).join(),
    departments.flatMap((one) => (one.problem === undefined ? one.packages.map(({ id }) => id) : ['-'])).join()
  ])

describe('Zeitpunkte', () => {
  it('nehmen je Datei den letzten Stand bis dahin', () => {
    const lead = [shot(6, { ...WITH_BUILD, packages: [building('a')] }), shot(8, WITH_BUILD)]
    const files = { [BUILD_KEY]: [report(7, [building('b')]), report(9, [])] }
    expect(seen({ now, lead, files })).toEqual([
      ['06:00', 'a', '-'],
      ['07:00', 'a', 'b'],
      ['08:00', '', 'b'],
      ['09:00', '', '']
    ])
  })

  it('fassen die gleiche Commit-Zeit auf zwei Branches zu einem zusammen, mit beiden Ständen', () => {
    const lead = [shot(6, WITH_BUILD), shot(7, { ...WITH_BUILD, packages: [building('a')] })]
    const files = { [BUILD_KEY]: [report(7, [building('b')])] }
    expect(seen({ now, lead, files }).at(-1)).toEqual(['07:00', 'a', 'b'])
    expect(seen({ now, lead, files })).toHaveLength(2)
  })

  it('beginnen mit dem ersten Schnappschuss von lauf.json, auch wenn ein Fachbereich früher schrieb', () => {
    const files = { [BUILD_KEY]: [report(3, []), report(4, [building('b')])] }
    expect(seen({ now, lead: [shot(6, WITH_BUILD)], files })).toEqual([['06:00', '', 'b']])
  })

  it('lassen weg, was nach dem gefragten Zeitpunkt kam', () => {
    expect(seen({ now: at(7), lead: [shot(6, {}), shot(8, {})] })).toHaveLength(1)
  })
})

describe('Lücken', () => {
  it('zählt Unlesbares, und dort gilt der Stand davor', () => {
    const lead = [
      shot(6, { ...WITH_BUILD, packages: [building('a')] }),
      { at: at(7), content: '<<<<<<< HEAD' },
      { at: at(8), content: null },
      { at: at(9), content: { packages: [] } }
    ]
    const files = { [BUILD_KEY]: [report(6, [building('b')]), { at: at(10), content: '{' }] }
    const { moments, gaps } = courseIn({ now, lead, files })
    expect(gaps).toEqual([{ reason: 'unreadable', count: 4 }])
    expect(moments).toHaveLength(1)
    expect(moments[0]?.departments[0]).toMatchObject({ problem: undefined, packages: [{ id: 'b' }] })
  })

  it('verliert wegen eines unbekannten Felds oder eines kaputten Pakets nicht den ganzen Stand', () => {
    const lead = [shot(6, { packages: [{ id: 'a', stufe: 3 }, { title: 'ohne Kennung' }] })]
    expect(courseIn({ now, lead })).toMatchObject({ gaps: [], moments: [{ run: { packages: [{ id: 'a' }] } }] })
  })

  it('merkt, wo eine Datei dazukommt, die es schon länger gab: Was sie zeigt, war womöglich lange vorher so', () => {
    const lead = [shot(6, {}), shot(8, WITH_BUILD), shot(9, WITH_BUILD)]
    const from = (hour: number) =>
      courseIn({ now, lead, files: { [BUILD_KEY]: [report(hour, [building('b')])] } }).moments.map(({ late }) => !!late)
    expect(from(6)).toEqual([false, true, false])
    // Den Eintrag schreibt immer ein eigener Commit kurz danach; das ist noch kein Nachreichen.
    expect(from(7.9)).toEqual([false, false, false, false])
  })

  it('nennt einen Branch, den es hier nicht gibt, einmal und rechnet mit dem Rest', () => {
    const { moments, gaps } = courseIn({ now, lead: [shot(6, WITH_BUILD), shot(7, WITH_BUILD)] })
    expect(gaps).toEqual([{ reason: 'unknown-branch', branches: ['beispiel/bau'] }])
    expect(moments).toHaveLength(2)
  })

  it('hat ohne den Branch von lauf.json oder ohne lesbaren Stand keine Zeitpunkte', () => {
    expect(courseIn({ now, lead: [] })).toEqual({ moments: [], gaps: [{ reason: 'no-snapshots' }] })
    const missing = courseIn({ now, lead: [], files: { 'beispiel/leitung:factory/lauf.json': undefined as never } })
    expect(missing).toEqual({ moments: [], gaps: [{ reason: 'unknown-branch', branches: ['beispiel/leitung'] }] })
  })

  it('beginnt im flachen Klon erst, wo jede Datei einen Stand hat, damit sein Rand nicht wie eine Ankunft aussieht', () => {
    const lead = [shot(6, WITH_BUILD), shot(8, { ...WITH_BUILD, packages: [delivered('a')] })]
    const files = { [BUILD_KEY]: [report(9, [building('b')]), report(10, [])] }
    expect(seen({ now, lead, files, shallow: true })).toEqual([
      ['09:00', 'a', 'b'],
      ['10:00', 'a', '']
    ])
    expect(courseIn({ now, lead, files, shallow: true }).gaps).toEqual([{ reason: 'shallow' }])
  })

  it('sagt, wie viele Zeiten vom Umschreiben der Geschichte stammen', () => {
    const lead = [shot(6, {}), { ...shot(7, {}), rewritten: true }]
    expect(courseIn({ now, lead }).gaps).toEqual([{ reason: 'rewritten', count: 1 }])
  })
})
