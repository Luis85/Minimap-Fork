// Welche Tickets ein Commit nennt, und welche davon er bringt.
import { expect, it } from 'vitest'
import { namedTickets } from '@scripts/factory/tickets-im-betreff.ts'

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
  ['Kasse 2 mit 05 Bons', [], []]
])('liest „%s“', (subject, brings, names) => {
  expect(read(subject)).toEqual({ brings, names })
})

it('nennt, was nur im Text steht', () => {
  expect(read('Bon', 'kasse/05 und 06.')).toEqual({ brings: [], names: ['kasse/05', 'kasse/06'] })
})
