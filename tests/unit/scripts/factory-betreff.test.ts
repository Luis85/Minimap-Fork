// Welche Tickets ein Commit nennt, und welche davon er bringt.
import { expect, it } from 'vitest'
import { areasIn, idsIn, packagesIn, sameId, wholeWordsIn } from '@scripts/factory/kennungen-im-text.ts'
import { ANY_AREA, looselyNamed, namedTickets } from '@scripts/factory/tickets-im-betreff.ts'

/** Was der Betreff bringt, und was er nur nennt; Lesarten ohne den Bereich `kasse` oder `bon-druck` passen auf kein Paket. */
const read = (subject: string, body?: string) => {
  const all = namedTickets(subject, body).filter(({ id }) => /^(?:kasse|bon-druck)\//u.test(id))
  const of = (brings: boolean) =>
    all.filter((one) => one.brings === brings).map(({ id, title }) => (title ? `${id} ${title}` : id))
  return { brings: of(true), names: of(false) }
}

it.each<[string, string[], string[]]>([
  ['kasse/05 gemergt', ['kasse/05'], []],
  ['kasse/5-bon: gebaut', ['kasse/05 5-bon'], []],
  ['pr-12/kasse-05 gemergt', ['kasse/05'], []],
  ['kasse/05 und kasse/06 gemergt', ['kasse/05', 'kasse/06'], []],
  ['kasse/05 und 06 in den Umbau gemergt', ['kasse/05', 'kasse/06'], []],
  ['kasse/05, 06 und bon-druck/7: gebaut', ['kasse/05', 'kasse/06', 'bon-druck/07'], []],
  ['kasse/05 bis 08 gemergt', ['kasse/05', 'kasse/06', 'kasse/07', 'kasse/08'], []],
  ['kasse/05 bis 817522 gemergt', ['kasse/05'], []],
  ['kasse/05, 12 Tests dazu', ['kasse/05'], ['kasse/12']],
  ['kasse/05 in kasse/06 gemergt', ['kasse/05'], ['kasse/06']],
  ['feat: kasse/05 und 06 gebaut', [], ['kasse/05', 'kasse/06']],
  ['Zwei Befunde (kasse/05, bon-druck/06)', [], ['kasse/05', 'bon-druck/06']],
  ["Merge branch 'pr-12/kasse-05-bon' into pr-12/bon-druck-06", ['kasse/05 05-bon'], ['bon-druck/06']],
  ["Merge branches 'pr-12/kasse-05' and 'pr-12/bon-druck-06'", ['kasse/05', 'bon-druck/06'], []],
  ['Merge pull request #7 from wer/kasse/05-bon', ['kasse/05 05-bon'], []],
  ['Kasse 2 mit 05 Bons', [], []],
  ['kasse/04–06 gemergt', ['kasse/04', 'kasse/05', 'kasse/06'], []],
  ['kasse/04-06 gemergt', ['kasse/04', 'kasse/05', 'kasse/06'], []],
  ['kasse/04 - 06 gemergt', ['kasse/04', 'kasse/05', 'kasse/06'], []],
  ['kasse/04 bis kasse/06 gemergt', ['kasse/04', 'kasse/05', 'kasse/06'], []],
  ['kasse/02, 04–06 gemergt', ['kasse/02', 'kasse/04', 'kasse/05', 'kasse/06'], []],
  ['kasse/04/05 gemergt', ['kasse/04', 'kasse/05'], []],
  ['kasse/04 / 05 gemergt', ['kasse/04', 'kasse/05'], []],
  ['kasse/04; 05', ['kasse/04', 'kasse/05'], []],
  ['kasse/04-bon Und 05-rabatt gemergt', ['kasse/04 04-bon', 'kasse/05 05-rabatt'], []],
  ['kasse/04..06 gemergt', ['kasse/04', 'kasse/05', 'kasse/06'], []],
  ['kasse/04 to 06 merged', ['kasse/04', 'kasse/05', 'kasse/06'], []],
  ['kasse/{04,05} gemergt', ['kasse/04', 'kasse/05'], []],
  ['kasse/05 – 07 Tests dazu', ['kasse/05'], ['kasse/06', 'kasse/07']],
  ['kasse\u201105 gemergt', ['kasse/05'], []],
  ["Merge branch 'pr-12/kasse-04-06'", ['kasse/04 04-06'], ['kasse/04', 'kasse/05', 'kasse/06']],
  ['.scratch/kasse/issues/05-bon.md nachgezogen', ['kasse/05 05-bon'], []]
])('liest „%s“', (subject, brings, names) => {
  expect(read(subject)).toEqual({ brings, names })
})

it('nennt, was nur im Text steht', () => {
  expect(read('Bon', 'kasse/05 und 06.')).toEqual({ brings: [], names: ['kasse/05', 'kasse/06'] })
})

it.each<[string, string[]]>([
  ['12, 13 und 14 gemergt', ['12', '13', '14']],
  ['Bon, Ticket 05 fertig', ['05']],
  ['Tickets 05 bis 07 fertig', ['05', '06', '07']],
  ['12 Tests dazu', []],
  ['3 Befunde behoben, 2 offen', []]
])('liest Nummern ohne Bereich, aber keine Mengen: „%s“', (subject, numbers) => {
  expect(namedTickets(subject).map(({ id }) => id)).toEqual(numbers.map((one) => `${ANY_AREA}/${one}`))
})

it.each<[string, string[], string[]]>([
  ['K2 in den Umbau gemergt', ['K2'], ['K1', 'K3']],
  ['AGENT-3, 16 bis 19, N1 und QUALITAET-2 (Agent) gemergt', ['AGENT-17', 'AGENT-N1', 'QUALITAET-2'], ['AGENT-4']],
  ['ECS-N3 bis N6 gemergt', ['ECS-N05'], ['ECS-5', 'ECS-N7']],
  ['m2-10: behoben', ['M2-10'], ['M2-1']],
  ["Merge branch 'pr-12/drucker'", ['drucker'], ['pr-12']],
  ['Der drucker druckt 5 Bons', [], ['drucker', 'K5']],
  ['K1/K2/K3 in den Umbau gemergt', ['K1', 'K2', 'K3'], ['K4']],
  ['FACTORY-49/50 behoben', ['FACTORY-49', 'FACTORY-50'], ['FACTORY-51']],
  ['FACTORY-49-55 behoben', ['FACTORY-49', 'FACTORY-52', 'FACTORY-55'], ['FACTORY-56']],
  ['ECS-1, 4-6 und K1-K3', ['ECS-5', 'K2'], ['ECS-3']],
  ['K1..K3 gemergt', ['K1', 'K2', 'K3'], ['K4']],
  ['FACTORY-49 (Bon) und 50 (Storno) mit 12 Tests', ['FACTORY-49', 'FACTORY-50'], ['FACTORY-12']],
  ['FACTORY-{49,50} und ECS 7', ['FACTORY-49', 'FACTORY-50', 'ECS-7'], []],
  ['FACTORY-49\n\nIn Schritt 50 dazu', ['FACTORY-49'], ['FACTORY-50']]
])('findet Kennungen von Befunden und Paketen: „%s“', (text, inside, outside) => {
  const ids = idsIn(text)
  expect(inside.filter((id) => !ids.includes(sameId(id)))).toEqual([])
  expect(outside.filter((id) => ids.includes(sameId(id)))).toEqual([])
})

/** Die Tickets, die es gibt. */
const isTicket = (name: string): boolean => ['geteilte-domaene/13', 'phase-3/13'].includes(name)

it.each([
  'geteilte-domaene/13: Ports',
  'geteilte-domaene/13-ports.',
  'geteilte-domaene/13, 14 und 15 gemergt',
  'geteilte-domaene/13–15 gemergt',
  'geteilte-domaene/13/14 gemergt',
  'geteilte-domaene/{13,14} und kasse/(05, 06)',
  'geteilte-domaene/#13',
  '.scratch/geteilte-domaene/issues/13-ports.md',
  "Merge branch 'pr-12/geteilte-domaene/13'"
])('liest den Bereich eines Tickets nicht als Paket: „%s“', (text) => {
  expect(packagesIn(text, isTicket)).not.toContain('geteilte-domaene')
  expect(wholeWordsIn(text, isTicket)).not.toContain('geteilte-domaene')
  expect(areasIn(text, isTicket)).toContain('geteilte-domaene')
})

it.each<[string, string]>([
  ['geteilte-domaene gemergt', 'geteilte-domaene'],
  ["Merge branch 'pr-12/geteilte-domaene'", 'geteilte-domaene'],
  ['geteilte-domaene/13 und geteilte-domaene gemergt', 'geteilte-domaene'],
  ['wer/geteilte-domaene/ports', 'geteilte-domaene'],
  // Ohne ein solches Ticket ist es ein Branch des Pakets, oder der Schrägstrich zählt zwei Pakete auf.
  ["Merge branch 'pr-12/drucker/2'", 'drucker'],
  ["Merge branch 'pr-12/bon-druck/2-nachtrag'", 'bon-druck'],
  ['geteilte-domaene/14 gemergt', 'geteilte-domaene'],
  ['phase-2/13 gemergt', 'phase-2']
])('liest eine eigene Nennung weiter als Paket: „%s“', (text, id) => {
  expect(packagesIn(text, isTicket)).toContain(id)
  expect(wholeWordsIn(text, isTicket)).toContain(id)
})

it('liest auch einen Bereich, der auf eine Nummer endet, nicht als Paket', () => {
  const text = 'phase-3/13 gemergt'
  expect(packagesIn(text, isTicket)).not.toContain('phase-3')
  expect(wholeWordsIn(text, isTicket)).not.toContain('phase-3')
  expect(areasIn(text, isTicket)).toContain('phase-3')
})

it.each<[string, string[]]>([
  ['kasse/04 (Bon) und 05 (Storno) gemergt', ['kasse/05']],
  ['kasse/04, dann 05', ['kasse/05']],
  ['kasse/04 (Bon) bis 06 (Storno)', ['kasse/05', 'kasse/06']],
  ['Kasse 05 gemergt', ['kasse/05']],
  ['Bon für kasse: Ticket 12 fertig', ['kasse/12']],
  ['04 (Bon) und 05 (Storno)', [`${ANY_AREA}/04`, `${ANY_AREA}/05`]],
  ['kasse/04 (node/24), dann 05', ['kasse/05']],
  ['kasse/04 mit 12 Tests (#13)', []],
  ['12 Tests für den Bon, 5', []]
])('ordnet Nummern dem Bereich weiter vorn zu: „%s“', (subject, ids) => {
  const loose = looselyNamed(subject, '', (area) => area === 'kasse')
  expect(loose.map(({ id }) => id)).toEqual(ids)
  expect(loose.some(({ brings }) => brings)).toBe(false)
})

it('liest auch ein endloses Wort in einem fremden Commit, ohne dass Zeit oder Speicher davonlaufen', () => {
  for (const part of ['-1', '.', '-', '1/', 'a/1/']) {
    const long = `kasse/05${part.repeat(400_000 / part.length)} und kasse/06`
    const all = namedTickets(long)
    expect(all.some(({ id }) => id === 'kasse/06')).toBe(true)
    // Quadratisch gelesen wären es allein bei „-1“ zweihunderttausend Lesarten mit je bis zu 400 KB.
    if (part === '-1') expect(all.length).toBeLessThan(500)
    expect(idsIn(long)).toContain('06')
    expect(looselyNamed(long, long, () => true).length).toBeLessThan(500_000)
  }
}, 20_000)
