// `npm run stapel`: Regeln, Lesen der Antworten von GitHub und Git und Ausgabe, ohne Git und Netz.
import { describe, expect, it } from 'vitest'
import type { LieferPr } from '../../../scripts/lieferweg/weg.ts'
import { alsMarkdown } from '../../../scripts/stapel/ausgabe.ts'
import { aufrufAus } from '../../../scripts/stapel/aufruf.ts'
import { leseStapel } from '../../../scripts/stapel/lesen.ts'
import { ciAus, gliederAb, stapelAus, type Gelesen, type Stapel } from '../../../scripts/stapel/stapel.ts'

const pr = (nummer: number, zweig: string, basis: string): LieferPr => ({
  ...{ nummer, zweig, basis, titel: `Titel ${nummer}`, stufe: 'in-development', rot: [], entwurf: true, marken: [] },
  ...{ geaendert: '2026-12-27T15:00:00Z', kopf: `${nummer}`.repeat(40).slice(0, 40) }
})
const A = pr(1, 'a', 'main')
const B = pr(2, 'b', 'a')
const C = pr(3, 'c', 'b')
const inOrdnung: Gelesen = {
  ...{ hinterBasis: 0, konflikte: [], hinterWurzel: 0 },
  pruefungen: [{ name: 'Entwurf grün', ergebnis: 'gruen' }]
}
const stapel = (mehr: Record<number, Partial<Gelesen>> = {}, mitLieferungen = false): Stapel =>
  stapelAus({
    ...{ wurzel: A, prs: [C, B, A], mitLieferungen },
    gelesen: new Map([1, 2, 3].map((nummer) => [nummer, { ...inOrdnung, ...mehr[nummer] }]))
  })
const schritte = (...args: Parameters<typeof stapel>): string[] =>
  stapel(...args).schritte.map(({ amZug, text }) => `${amZug}: ${text}`)

describe('Glieder', () => {
  it('stehen direkt hinter ihrem Unterbau, ohne fremde Pull Requests', () => {
    const daneben = pr(4, 'd', 'main')
    const zweiter = pr(5, 'e', 'a')
    const reihe = gliederAb(A, [zweiter, daneben, C, B, A])
    expect(reihe.map(({ nummer }) => nummer)).toEqual([1, 2, 3, 5])
  })
  it('enden bei einem Kreis, statt sich zu drehen', () => {
    const x = pr(7, 'x', 'y')
    const y = pr(8, 'y', 'x')
    expect(gliederAb(x, [x, y]).map(({ nummer }) => nummer)).toEqual([7, 8])
  })
})

describe('Nächste Schritte', () => {
  it('gibt es keine, wenn alles auf dem Stand seiner Basis ist', () => {
    expect(schritte()).toEqual([])
    expect(alsMarkdown(stapel())).toContain('**Der Stapel ist auf dem Stand seiner Basen.**')
  })
  it('unterscheiden Konflikt und bloßen Rückstand', () => {
    expect(schritte({ 1: { hinterBasis: 4 } })).toEqual(['Integration: #1: 4 Commits hinter `main`, ohne Konflikt'])
    expect(schritte({ 3: { hinterBasis: 9, konflikte: ['x.ts'] } })).toEqual(['Umsetzung: #3: Konflikt mit #2 in x.ts'])
  })
  it('kommen von unten: Was auf einem wackeligen Unterbau steht, wartet auf das unterste Glied', () => {
    const wackelig = { 1: { hinterBasis: 1 }, 2: { konflikte: ['a', 'b', 'c', 'd'] }, 3: { hinterBasis: 5 } }
    expect(schritte(wackelig)).toEqual(['Integration: #1: 1 Commits hinter `main`, ohne Konflikt'])
    expect(stapel(wackelig).glieder.map(({ wartetAuf }) => wartetAuf)).toEqual([undefined, 1, 1])
    expect(alsMarkdown(stapel(wackelig))).toContain('| 5 zurück, wartet auf #1 |')
  })
  it('nennen rote CI auch bei einem Glied, das wartet', () => {
    const rot: Partial<Gelesen> = { pruefungen: [{ name: 'Unit', ergebnis: 'rot' }] }
    expect(schritte({ 1: { hinterBasis: 1 }, 2: rot })).toContain('Umsetzung: #2: CI ist rot')
  })
  it('nennen neue Lieferungen und solche, die am Ziel vorbei gebaut sind', () => {
    const commit = 'f'.repeat(40)
    const mit = {
      1: { lieferung: { commit, stand: 'neu' } },
      2: { lieferung: { commit, stand: 'auseinander' } }
    } as const
    expect(schritte({ ...mit, 3: { lieferung: null } }, true)).toEqual([
      'Integration: #1: Lieferung `ffffffffff` prüfen',
      'Lieferant: #2: Lieferung `ffffffffff` enthält `2222222222` nicht, zuerst diesen Stand holen'
    ])
  })
})

describe('Hinweise und Lücken', () => {
  it('warnen, wenn ein Glied mehr von der Wurzel enthält als sein Unterbau', () => {
    expect(stapel({ 2: { hinterWurzel: 50 }, 3: { hinterWurzel: 10 } }).hinweise).toEqual([
      '#3 enthält mehr von #1 als sein Unterbau #2: Die Lösung der Konflikte von dort übernehmen, nicht neu lösen.'
    ])
    expect(stapel({ 2: { hinterWurzel: 10 }, 3: { hinterWurzel: 10 } }).hinweise).toEqual([])
  })
  it('melden Ungelesenes und nennen den Stapel dann nicht in Ordnung', () => {
    const gelesen = new Map<number, Gelesen>([
      [1, inOrdnung],
      [2, { hinterBasis: 0, hinterWurzel: 0 }],
      [3, inOrdnung]
    ])
    const luecke = stapelAus({ wurzel: A, prs: [C, B, A], gelesen, mitLieferungen: false })
    expect(luecke.luecken).toEqual(['#2: Prüfungen der CI, Konflikte mit der Basis'])
    expect(alsMarkdown(luecke)).toContain('aber nicht alles gelesen')
    expect(stapel({}, true).luecken).toEqual(['#1: Lieferung', '#2: Lieferung', '#3: Lieferung'])
  })
  it('fassen die CI zusammen, rot zuerst', () => {
    expect(ciAus(undefined)).toBe('unbekannt')
    expect(ciAus([])).toBe('keine')
    expect(ciAus([{ name: 'x', ergebnis: 'offen' }])).toBe('läuft')
    expect(
      ciAus([
        { name: 'x', ergebnis: 'offen' },
        { name: 'y', ergebnis: 'rot' }
      ])
    ).toBe('rot')
  })
})

describe('Aufruf', () => {
  it('nimmt eine Nummer und wahlweise einen Fork', () => {
    expect(aufrufAus(['#369', '--fork', 'ada/kasse-fork', '--json'])).toEqual({
      ...{ wurzel: 369, fork: 'ada/kasse-fork', json: true }
    })
    for (const falsch of [[], ['x'], ['0'], ['1', '2'], ['1', '--fork', 'ohne-repo'], ['1', '--unbekannt']])
      expect(aufrufAus(falsch)).toBeUndefined()
  })
})

describe('Lesen', () => {
  const roh = ({ nummer, titel, zweig, basis, kopf }: LieferPr) => ({
    ...{ number: nummer, title: titel, body: null, draft: true, updated_at: '', labels: [] },
    ...{ head: { ref: zweig, sha: kopf }, base: { ref: basis } }
  })
  const neu = 'e'.repeat(40)
  const lauf = (file: string, args: readonly string[]): Promise<string> => {
    const ruf = args.join(' ')
    if (file === 'gh') {
      if (ruf.includes('pulls?')) return Promise.resolve(JSON.stringify([A, B].map(roh)))
      if (ruf.includes('/check-runs')) return Promise.resolve('{"check_runs":[]}')
      if (ruf.includes('matching-refs/heads/pr-1/'))
        return Promise.resolve(JSON.stringify([{ ref: 'refs/heads/pr-1/uebertrag', object: { sha: neu } }]))
      if (ruf.includes('matching-refs')) return Promise.resolve('[]')
      if (ruf.includes('compare/')) return Promise.resolve('{"status":"ahead"}')
    }
    if (args[0] === 'rev-list') return Promise.resolve('3\n')
    // Exit 1 heißt Konflikt: erst der Baum, dann die Dateien.
    if (args[0] === 'merge-tree') return Promise.reject(Object.assign(new Error(), { code: 1, stdout: 'baum\nx.ts\n' }))
    return Promise.reject(new Error(`unerwartet: ${file} ${ruf}`))
  }
  it('verbindet GitHub, Git und den Fork', async () => {
    const angaben = await leseStapel(1, 'ada/kasse-fork', lauf)
    expect(angaben?.gelesen.get(1)).toEqual({
      ...{ hinterBasis: 3, konflikte: ['x.ts'], pruefungen: [] },
      lieferung: { commit: neu, stand: 'neu' }
    })
    expect(angaben?.gelesen.get(2)).toMatchObject({ hinterWurzel: 3, lieferung: null })
  })
  it('fragt ohne Fork nicht nach Lieferungen und kennt nur offene Pull Requests', async () => {
    expect((await leseStapel(1, undefined, lauf))?.gelesen.get(1)).not.toHaveProperty('lieferung')
    expect(await leseStapel(99, undefined, lauf)).toBeUndefined()
  })
})
