/** Andere Tickets lassen fremden Text im Abschnitt „Tickets“ einer Beschreibung stehen (REL-154). */
import * as fc from 'fast-check'
import { expect, it } from 'vitest'
import { newRecord, writeRecord } from '@src/main/pull-requests/records'
import { parseRecord, ticketsIn } from '@src/shared/pull-request-record'

const [a, b, c] = ['01-csv', '02-pdf', '03-druck'].map((name) => `.scratch/a/issues/${name}.md`) as [
  string,
  string,
  string
]
const input = { contextId: 'work', title: 'CSV', description: '', branch: 'csv', base: 'main', tickets: [] }

/** Die Beschreibung, wenn an einer Akte mit `description` nur die Tickets wechseln. */
function changed(description: string, tickets: string[]) {
  const original = parseRecord(
    writeRecord({ ...newRecord('csv', input), description, tickets: ticketsIn(description) })
  )!
  return parseRecord(writeRecord({ ...original.item, tickets }, original))!.item.description
}

const section = `Ziel\n\n## Tickets\n\nErst ${'`'}#7${'`'} abwarten.\n\n- \`${a}\` · gebaut\n- \`${b}\`: zuerst\n\nDanach Doku.\n\n## Nachweis\n\nBild`

it('ergänzt ein Ticket, ohne Erläuterungen und Sätze im Abschnitt zu entfernen', () => {
  expect(changed(section, [a, b, c])).toBe(section.replace(': zuerst\n', `: zuerst\n- \`${c}\`\n`))
})

it('entfernt nur die Zeile des entfernten Tickets', () => {
  expect(changed(section, [b])).toBe(section.replace(`- \`${a}\` · gebaut\n`, ''))
})

it('ordnet um und behält dabei die Zeilen und den übrigen Text', () => {
  const next = changed(section, [b, a])
  expect(ticketsIn(next)).toEqual([b, a])
  for (const text of ['Erst `#7` abwarten.', '· gebaut', ': zuerst', 'Danach Doku.', '## Nachweis\n\nBild'])
    expect(next).toContain(text)
})

it('speichert immer genau die gewählten Tickets und behält jede Zeile ohne Ticket (Zufall)', async () => {
  const line = fc.constantFrom('', 'Text', '- Punkt', `- \`${a}\``, `- \`${a}\` · gebaut`, `${b} und ${c}`, `  ${c}`)
  const lines = fc.array(line, { maxLength: 8 })
  await fc.assert(
    fc.property(lines, fc.boolean(), fc.shuffledSubarray([a, b, c]), (body, after, tickets) => {
      const text = ['Ziel', '', '## Tickets', ...body, ...(after ? ['## Ende', 'Schluss'] : [])].join('\n')
      const next = changed(text, tickets)
      expect(ticketsIn(next)).toEqual(tickets)
      const own = (all: string) => all.split('\n').filter((one) => one === 'Text' || one === '- Punkt')
      expect(own(next)).toEqual(own(text))
      if (after) expect(next.endsWith('## Ende\nSchluss')).toBe(true)
      expect(changed(next, tickets)).toBe(next)
    }),
    { seed: 154, numRuns: 1000 }
  )
})
