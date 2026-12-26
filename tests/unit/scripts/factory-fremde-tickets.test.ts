// Ob ein Betreff neben dem Ticket eines Pakets ein fremdes bringt (FACTORY-80).
import { expect, it } from 'vitest'
import { nameOf } from '@scripts/leitstand/zaehlen.ts'
import { bringsStranger } from '@scripts/factory/fremde-tickets.ts'

/** Im Paket stehen `kasse/05` und `kasse/06`; Bereiche gibt es zwei. */
const brings = (subject: string, titles: readonly string[] = []): boolean =>
  bringsStranger(subject, {
    isArea: (area) => ['kasse', 'bon-druck'].includes(area),
    isPlanned: ({ id }) => ['kasse/05', 'kasse/06'].includes(nameOf(id.toLowerCase())?.id ?? ''),
    isTitle: ({ title }) => titles.includes(title ?? '')
  })

it.each([
  'kasse/05 und kasse/77 gemergt',
  'kasse/05/77 gemergt',
  'kasse/05 und 77 gemergt',
  'kasse/05 und node/24 gemergt',
  'kasse/05: Bon, kasse/77: Rabatt',
  'kasse/05: Bon, kasse/77-rabatt',
  'kasse/05: Bon, bon-druck/05: Rabatt',
  'kasse/05: Bon, kasse/06 und 77 gemergt',
  'kasse/05 Bon und kasse/77 Rabatt in stand gemergt',
  'kasse/05 (Bon), dann kasse/77 (Rabatt) gemergt',
  'kasse/05 (Bon) sowie Ticket 77 gemergt',
  'kasse/05 (Bon) sowie Tickets 06 und 77 gemergt',
  'kasse/05 (Bon) und 77 (Rabatt) in stand gemergt',
  'kasse/05 (Bon), 06 und 77 in stand gemergt',
  'kasse/05 (Bon), 077/078 in stand gemergt',
  'kasse/05 in stand, kasse/77 in stand gemergt',
  'kasse/05 in kasse/78 und kasse/77 in stand gemergt',
  'kasse/05: Bon, siehe kasse/70, kasse/77 gemergt',
  'kasse/05: Bon, pr-12/kasse-77 gemergt',
  'kasse/05, KASSE-7 und kasse/77 behoben',
  'kasse/05, KASSE-7 und Ticket 77 behoben',
  "Merge branches 'kasse-05' and 'bon-neu'",
  "Merge branch 'pr-12/kasse-05-kasse-77'",
  "Merge branch 'pr-12/kasse-05-und-bon-druck-77-rabatt'",
  'pr-12/kasse-05-kasse-77 gemergt'
])('meldet das fremde: „%s“', (subject) => {
  expect(brings(subject)).toBe(true)
})

it.each([
  'kasse/05: Bon',
  'kasse/05: Bon, kasse/06: Storno',
  'kasse/05 (Bon) sowie Ticket 06 gemergt',
  'kasse/05: Umstieg auf node/24 und utf-8',
  'kasse/05 (Bon, siehe kasse/77) in kasse/78 gemergt',
  'kasse/05: Bon in den Branch pr-12/kasse-78 gemergt',
  'kasse/05: Bon, siehe auch kasse/77',
  'kasse/05: Bon, siehe Ticket 77',
  'kasse/05: Bon, siehe kasse/70 und 71 gemergt',
  'kasse/05: Bon, vgl. kasse/77',
  'kasse/05, KASSE-7 behoben',
  'kasse/05 (Bon), KASSE-7 behoben',
  'kasse/05: Bon, KASSE-7 und 8 behoben',
  'kasse/05, KASSE-7 und 8 behoben',
  'kasse/05, KASSE-7 und 8 gemergt',
  'kasse/05, KASSE-7/8 behoben',
  'kasse/05 (Bon) und REL-147 in stand gemergt',
  'kasse/05 (Bon), 12 Tests dazu',
  'kasse/05 (Bon), 12 und 13 Zeilen',
  'kasse/05 (Bon), 2/3 in stand gemergt',
  'kasse/05 Bon, 12 Tests, 3 Zeilen',
  "Merge branch 'pr-12/kasse-05-2'",
  "Merge branch 'pr-12/kasse-05-phase-3'",
  "Merge branch 'pr-12/kasse-05-kasse-06'",
  "Merge branch 'pr-12/kasse-05' into pr-12/kasse-78"
])('hält nichts anderes für ein fremdes: „%s“', (subject) => {
  expect(brings(subject)).toBe(false)
})

it('liest ein Ticket, das selbst wie zwei klingt, als eines', () => {
  expect(brings("Merge branch 'kasse-05-kasse-77'", ['05-kasse-77'])).toBe(false)
})

it('bleibt bei einem endlosen Betreff schnell', () => {
  const long = Array.from({ length: 20_000 }, (_, nth) => `kasse-05-kasse-${nth}`)
  expect(brings(long.join(' und '))).toBe(true)
  expect(brings(`Merge branch '${long.join('-')}'`)).toBe(true)
}, 20_000)
