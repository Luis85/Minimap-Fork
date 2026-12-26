// Das Schaubild „Soll und Ist“: Aufbau aus `lauf.json`, gezählt aus den Tickets auf dem Stand-Branch.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { overview } from '@scripts/leitstand/rechnen.ts'
import { enterArchitecture } from '@scripts/leitstand/schaubild.ts'
import { toHtml } from '@scripts/leitstand/seite.ts'
import { NOW, runOf, workshop } from './leitstand.testutil.ts'
import { ready, strandRepository } from './zaehlen.testutil.ts'

const part = (id: string, tickets?: string[], more: object = {}) => ({
  id,
  title: id,
  ...(tickets && { tickets }),
  ...more
})
const drawn = (parts: object[], more: object = {}) => ({
  title: 'Kasse',
  architecture: { layers: [{ title: 'Kern', parts }] },
  ...more
})
const planned = (...ids: string[]) => ids.map((id) => ({ id, title: `Titel ${id}`, built: id.endsWith('1') }))

/** Zählt gegen diese Tickets und nennt je Baustein, welche er bekam. */
function counted(parts: object[], ...ids: string[]) {
  const raw = drawn(parts)
  const lines = enterArchitecture({ raw, run: runOf(raw) }, planned(...ids))
  const layers = raw.architecture.layers as { parts: { id: string; counted?: { id: string }[] }[] }[]
  const got = layers[0]?.parts.map((one) => one.counted?.map(({ id }) => id))
  return { lines, got }
}
const pageOf = (run: object, options = {}): string => toHtml(overview(runOf(run), [], { now: NOW }), options)

describe('Die Zuordnung der Tickets', () => {
  it('kennt ein Ticket, eine Spanne und den Rest eines Bereichs, gleich in welcher Reihenfolge', () => {
    const parts = [part('rest', ['k/*']), part('spanne', ['k/2..4']), part('eins', ['k/7', 'l/01'])]
    const { got, lines } = counted(parts, 'k/10', 'k/02', 'k/04', 'k/07', 'k/09', 'l/01')
    expect(got).toEqual([
      ['k/09', 'k/10'],
      ['k/02', 'k/04'],
      ['k/07', 'l/01']
    ])
    expect(lines).toEqual(['Schaubild: 1 von 6 Tickets gebaut.'])
  })

  it('findet ein Ticket mit doppelter Nummer unter seinem Dateinamen', () => {
    const { got } = counted([part('bon', ['k/04-bon']), part('rest', ['k/*'])], 'k/04-bon', 'k/04-rabatt')
    expect(got).toEqual([['k/04-bon'], ['k/04-rabatt']])
  })

  it('nennt fehlende, doppelte und unbekannte Tickets und zählt keines zweimal', () => {
    const parts = [part('a', ['k/01', 'k/09']), part('b', ['k/01..02', 'x/*'])]
    const { got, lines } = counted(parts, 'k/01', 'k/02', 'k/03')
    expect(got).toEqual([['k/01'], ['k/02']])
    expect(lines).toEqual([
      'Schaubild: 1 von 2 Tickets gebaut.',
      '  in keinem Baustein: k/03',
      '  in mehreren Bausteinen, gezählt beim ersten: k/01',
      '  nennt kein Ticket des Vorhabens: k/09, x/*'
    ])
  })
})

it('zählt mit `zaehlen` vom Stand-Branch und ergibt beim zweiten Mal dieselbe Datei', async () => {
  const strands = [{ id: 'bau', title: 'Bau', milestones: [{ title: 'Eins', tickets: ['k/01', 'k/02'] }] }]
  const run = drawn([part('kasse', ['k/*']), part('profil')], { stand: 'stand', main: 'main', strands })
  const { call, commit, git, put, read } = strandRepository(run)
  put('k/01-a', ready)
  put('k/02-b', ready)
  commit('Tickets')
  git('switch', '-q', '-c', 'stand')
  put('k/01-a', ready, 'build')
  commit('Gebaut')
  expect((await call(['zaehlen'])).out).toContain('Schaubild: 1 von 2 Tickets gebaut.')
  const { architecture } = read()
  expect(architecture.layers[0].parts).toEqual([
    {
      ...part('kasse', ['k/*']),
      counted: [
        { id: 'k/01', title: 'Ticket', built: true },
        { id: 'k/02', title: 'Ticket', built: false }
      ]
    },
    part('profil')
  ])
  await call(['zaehlen'])
  expect(read().architecture).toEqual(architecture)
}, 30_000)

describe('Das Bild', () => {
  const counts = (built: number, total: number) =>
    Array.from({ length: total }, (_, at) => ({ id: `k/0${at + 1}`, title: `<b>Bon ${at + 1}</b>`, built: at < built }))
  const run = drawn([
    part('Halb', ['k/*'], { target: 'So soll es sein.', actual: 'So ist es.', counted: counts(1, 4) }),
    part('Fertig', ['l/*'], { target: 'x', counted: counts(2, 2) }),
    part('Offen', ['m/*'], { counted: counts(0, 2) }),
    part('Neu', ['n/*']),
    part('Fremd', undefined, { actual: 'Bleibt so.' })
  ])

  it('füllt jeden Baustein nach seinem Anteil und sagt den Zustand auch als Wort', () => {
    const page = pageOf(run)
    const shown = [
      ...page.matchAll(/--go:([\d.]+)%"><summary class="face"><div class="head"><h4>(\w+)<\/h4><em>([^<]+)/gu)
    ]
    expect(shown.map(([, ...found]) => found)).toEqual([
      ['25', 'Halb', '1 von 4'],
      ['100', 'Fertig', 'fertig'],
      ['0', 'Offen', 'offen']
    ])
    expect(page).toContain('<h4>Neu</h4><em>noch nicht gezählt</em>')
    expect(page).toContain('<div class="part none"><div class="head"><h4>Fremd</h4><em>bleibt</em>')
    expect(page).toContain('aria-label="3 von 8 Tickets gebaut."')
  })

  it('klappt am Bildschirm die Tickets auf und lässt sie im PDF weg; fremder Text bleibt Text', () => {
    expect(pageOf(run)).toContain('<b>offen</b> &lt;b&gt;Bon 2&lt;/b&gt; <small>k/02</small>')
    const printed = pageOf(run, { print: true })
    expect(printed).toContain('<h4>Halb</h4>')
    expect(printed).not.toContain('Bon 2')
  })

  it('fehlt ohne Schichten ganz, samt seinem CSS', () => {
    expect(pageOf({ title: 'Kasse' })).not.toMatch(/class="arch"|\.arch\{/u)
  })

  it('steht auch in der Textausgabe', async () => {
    const { out } = await workshop(run).call(['zeigen'])
    expect(out).toContain('## Architektur: Soll und Ist\nKern:\n- Halb: 1 von 4\n- Fertig: fertig\n- Offen: offen')
  })
})

describe('Die Pflege', () => {
  const run = drawn([part('tor', ['k/*'], { actual: 'Alt.', counted: planned('k/01') })], {
    strands: [{ title: 'Bau', milestones: [{ title: 'Eins', total: 2, built: 1 }] }]
  })

  it('warnt, wenn das Bild andere Zahlen zeigt als der Fortschritt', async () => {
    const { out } = await workshop(run).call(['pruefen'])
    expect(out).toContain('Das Schaubild zeigt 1 von 1 gebaut, der Fortschritt 1 von 2. Neu rechnen mit: zaehlen')
  })

  it('ändert mit `baustein` einen Satz, ohne die Zählung anzufassen, und lehnt unbekannte ab', async () => {
    const { call, read } = workshop(run)
    expect((await call(['baustein', 'tor', '--ist', 'Neu.'])).out).toBe('Baustein „tor“ geändert: Ist.')
    expect(read().architecture.layers[0].parts[0]).toMatchObject({ actual: 'Neu.', counted: planned('k/01') })
    expect(await call(['baustein', 'fehlt', '--ist', 'x'])).toMatchObject({
      exitCode: 1,
      err: expect.stringContaining('Den Baustein „fehlt“ gibt es nicht.')
    })
  })

  it('baut aus derselben Datei zweimal dieselbe Seite', async () => {
    const { root, call } = workshop(run)
    await call(['bauen', 'a'])
    await call(['bauen', 'b'])
    const [a, b] = ['a', 'b'].map((folder) => readFileSync(join(root, folder, 'index.html'), 'utf8'))
    expect(a).toBe(b)
    expect(a).toContain('id="architektur"')
  })
})
