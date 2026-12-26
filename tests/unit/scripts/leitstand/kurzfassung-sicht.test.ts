// Oben fehlt nichts, was weiter unten auf den Nutzer wartet, und oben und unten sagen dasselbe.
import { describe, expect, it } from 'vitest'
import { TEXT } from '@scripts/leitstand/beschriftung.ts'
import { shortOf } from '@scripts/leitstand/fragen.ts'
import { briefOf } from '@scripts/leitstand/kurzfassung-sicht.ts'
import { viewOf } from '@scripts/leitstand/prozess-saetze.ts'
import { overview } from '@scripts/leitstand/rechnen.ts'
import { toHtml } from '@scripts/leitstand/seite.ts'
import { toText } from '@scripts/leitstand/text.ts'
import { NOW, runOf, updated, workshop } from './leitstand.testutil.ts'
import { at, building, delivered, example, processIn, reviewed, shot } from './prozess.testutil.ts'

const stateOf = (run: object) => overview(runOf({ title: 'Kasse', summary: { updated }, ...run }), [], { now: NOW })
const briefly = (run: object, print = false) => briefOf(stateOf(run), undefined, print ? TEXT.print : TEXT.page, print)
const asks = (length: number, part: object = {}) =>
  Array.from({ length }, (_, n) => ({ id: `q${n}`, text: `Frage ${n}?`, ...part }))
const STRANDS = [
  { title: 'Bon', total: 9, built: 4, proven: 4, delivered: 1 },
  { title: 'Lager', total: 5, metrics: { yours: 6 } }
]

describe('Was auf den Nutzer wartet', () => {
  it('nennt nach den Fragen auch Tickets und Abnahmen, mit dem Weg dorthin', () => {
    const { you, waiting, status } = briefly({ questions: asks(1), strands: STRANDS })
    expect(you).toMatchObject([
      { text: 'Frage 0?', target: 'frage-q0' },
      { text: '6 Tickets brauchen dich', target: 'strang-2', note: 'Lager; davon hängen Bautickets ab' },
      { text: '3 Tickets warten auf deine Abnahme', target: 'strang-1', note: 'Bon' }
    ])
    expect(waiting).toBe('Wartet auf dich: 1 Frage und 9 Tickets')
    expect(status).toBe('Braucht dich')
    const html = toHtml(stateOf({ strands: STRANDS }))
    for (const id of ['strang-1', 'strang-2', 'eingreifen']) {
      expect(html).toContain(`href="#${id}"`)
      expect(html).toContain(`id="${id}"`)
    }
    expect(toText(stateOf({ strands: STRANDS }))).toContain('- 6 Tickets brauchen dich: Lager')
  })
  it('sagt „Gerade nirgends.“ nur, wenn wirklich nichts wartet', () => {
    const last = (run: object) => /id="eingreifen"[^]*?<\/div>/u.exec(toHtml(stateOf(run)))?.[0]
    expect(last({ strands: [{ title: 'S', total: 3 }] })).toContain('Gerade nirgends.')
    expect(last({ strands: STRANDS })).not.toContain('Gerade nirgends.')
  })
  it('zeigt höchstens vier Fragen, zuerst, was etwas aufhält', () => {
    const questions = [...asks(14), { id: 'halt', text: 'Darf das?', blocks: 'zwei Tickets' }]
    const { you } = briefly({ questions })
    expect(you.map(({ text }) => text)).toEqual([
      'Darf das?',
      'Frage 0?',
      'Frage 1?',
      'Frage 2?',
      'und 11 weitere Fragen'
    ])
    expect(you.at(-1)?.target).toBe('entscheidungen')
  })
  it('schreibt aus, dass etwas nichts aufhält', () => {
    expect(briefly({ questions: asks(1, { blocks: 'nichts, Ticket 25 baut danach' }) }).you[0]?.note).toBe(
      'Hält nichts auf, Ticket 25 baut danach'
    )
    expect(briefly({ questions: asks(1, { blocks: 'nichts außer Ticket 3' }) })).toMatchObject({
      status: 'Braucht dich',
      you: [{ note: 'Hält auf: nichts außer Ticket 3' }]
    })
  })
  it('spricht im Bericht niemanden an', () => {
    expect(JSON.stringify(briefly({ strands: STRANDS }, true).you)).not.toMatch(/\bdich\b|\bdeine\b/u)
  })
  it('kürzt eine Frage ohne Kurzform auf ihren Fragesatz', () => {
    expect(shortOf({ text: 'Der Bon ist lang. Darf er kürzer werden?' })).toBe('Darf er kürzer werden?')
    const long = shortOf({ text: `Darf ${'sehr '.repeat(40)}viel weg?` })
    expect(long.length).toBeLessThanOrEqual(82)
    expect(long).toMatch(/sehr …$/u)
  })
})

it.each([
  ['Läuft', { questions: asks(1, { blocks: 'nichts, das kommt später' }) }],
  ['Braucht dich', { strands: [{ title: 'S', metrics: { yours: 1 } }] }],
  ['Hakt', { questions: asks(1), summary: { updated, stuck: ['Der Drucker fehlt.'] } }]
])('Der Kopf sagt „%s“, passend zu den drei Feldern', (word, run) => {
  expect(briefly(run).status).toBe(word)
  expect(toHtml(stateOf(run))).toContain(`class="state">${word}<`)
})

describe('Der Prozess in der Kurzfassung', () => {
  const plain = (text = ''): string => text.replaceAll('\u00A0', ' ')
  const seen = (scene: Parameters<typeof processIn>[0]) => {
    const view = viewOf(processIn(scene))
    return { view, said: briefOf(stateOf({}), view, TEXT.page) }
  }
  it('nennt den Engpass oben wie unten, und der Kopf heißt dann „Hakt“', () => {
    const packages = (n: number) => Array.from({ length: n }, (_, at) => reviewed(`p${at}`))
    const { view, said } = seen({
      now: at(4),
      lead: [shot(0, {}), shot(1, { packages: packages(1) }), shot(2, { packages: packages(3) })]
    })
    expect(said).toMatchObject({
      status: 'Hakt',
      where: [{ text: 'Der Prozess läuft, aber bei der Freigabe staut es sich.', target: 'prozess' }]
    })
    expect(plain(said.stuck[0]?.text)).toBe(
      'Engpass: 3 geprüfte Pakete warten auf die Freigabe, eines schon 3 Std. lang.'
    )
    expect(view.sentence).toContain('Nichts wartet länger, als es soll, aber bei der Freigabe staut es sich.')
    expect(view.neck.chip).toBe('Engpass: Freigabe')
  })
  it('sagt auch ohne Engpass, dass der Prozess stockt, und was ihn aufhält', () => {
    const packages = [building('a')]
    const { said } = seen({ now: at(8), lead: [shot(0, {}), shot(1, { packages })] })
    expect(said.stuck[0]?.text).toBe('Der Prozess stockt. Es hält auf: Im Bau.')
  })
  it('wiederholt unter „Wo es hakt“ nicht, was beim Nutzer liegt', () => {
    const questions = [{ id: 'q', text: 'Darf das?', blocks: 'alles' }]
    const lead = [shot(0, {}), shot(1, { questions }), shot(1.5, { questions })]
    expect(seen({ now: at(4), lead }).said.stuck).toEqual([])
  })
  it('stellt vorn, was stockt oder steht, und nennt je Stufe ihr Wort', () => {
    const { view } = seen(example())
    const words = view.metrics.map(({ word }) => word)
    expect(words.slice(0, words.lastIndexOf('stockt') + 1)).not.toContain('läuft')
    expect(view.rows.map(({ word }) => word)).toContain('stockt')
    const lone = seen({ now: at(2), lead: [shot(0, {}), shot(1, { packages: [delivered('a')] })] }).view
    expect(lone.rows.find(({ stage }) => stage === 'geplant')?.word).toBe('–')
  })
})

it.each([
  [['P1'], '1 schwerer Befund ist offen.'],
  [['P0'], '1 sehr schwerer Befund ist offen.'],
  [['P1', 'P0', 'P2'], '2 schwere Befunde sind offen, davon 1 sehr schwer.'],
  [['P1', 'P1'], '2 schwere Befunde sind offen.'],
  [['P2'], undefined]
])('Neben den Sätzen der Leitung steht, was schwer ist: %j', (severities, said) => {
  const findings = severities.map((severity, n) => ({ id: `F${n}`, title: `Fehler ${n}`, severity }))
  const { stuck } = stateOf({ findings, summary: { updated, stuck: ['Der Drucker fehlt.'] } }).summary
  expect(stuck).toEqual(['Der Drucker fehlt.', ...(said ? [said] : [])])
})

describe('Fehlt der Stand eines Fachbereichs,', () => {
  const read = (problems: readonly string[]) =>
    overview(
      runOf({ title: 'Kasse', summary: { updated }, findings: [] }),
      problems.map((title) => ({ id: title, title, problem: 'keine Laufdatei auf bon/stand' })),
      { now: NOW }
    )
  it('steht das unter „Wo es hakt“, statt dass dort „nirgends“ steht', () => {
    const state = read(['Review'])
    const said = 'Von einem Fachbereich fehlt der aktuelle Stand: Review. Was dort hakt, ist hier nicht zu sehen.'
    expect(state.summary).toMatchObject({ status: 'Hakt', stuck: [said], stuckPrinted: [said] })
    for (const print of [false, true]) expect(toHtml(state, { print })).toContain(said)
    expect(toText(state)).toContain(`- ${said}`)
  })
  it('nennt der Satz jeden, und ohne Lücke fehlt er', () => {
    expect(read(['Bau', 'Review']).summary.stuck[0]).toContain(
      'Von 2 Fachbereichen fehlt der aktuelle Stand: Bau, Review.'
    )
    expect(read([]).summary).toMatchObject({ status: 'Läuft', stuck: [] })
  })
})

describe('Hinweise an den, der den Leitstand führt', () => {
  it('nennen Anrede, Branchnamen, fehlende Titel und Kurzformen, nur in pruefen und bauen', async () => {
    const { call } = workshop({
      title: 'Kasse',
      summary: { updated, headline: 'Dein Drucker fehlt.' },
      recent: ['Der Bon ist fertig, auch im E-Mail-Versand.'],
      packages: [{ id: 'bon-7' }],
      questions: [{ id: 'lang', text: `Darf ${'sehr '.repeat(40)}viel weg?` }],
      cut: { milestone: 'M1', state: 'wartet auf bon-kit-alles' }
    })
    const { out, exitCode } = await call(['pruefen'])
    expect(exitCode).toBe(0)
    expect(out.split('\n')).toEqual([
      'Kurzfassung: „Dein“ spricht den Leser an, der Satz steht aber auch im Bericht. Sag es ohne Anrede',
      'Frage lang ist lang und hat keine Kurzform (short) für die Kurzfassung',
      'Stand zur Freigabe, M1: „bon-kit-alles“ klingt nach einem Branch. Sag, was noch fehlt',
      'Paket bon-7 hat keinen Titel, die Seite zeigt seine Kennung. Setzen mit: paket bon-7 --titel "…"'
    ])
    expect((await call(['zeigen'])).out).not.toContain('spricht den Leser an')
  })
  it('stehen auf der Seite gebündelt und im Bericht gar nicht', () => {
    const state = stateOf({ findings: [{ id: 'K7', state: 'behoben', severity: 'P2' }] })
    expect(state.upkeep).toHaveLength(2)
    expect(toHtml(state)).toContain('<summary>2 Hinweise zu den Laufdateien, um die sich der Delivery Manager kümmert')
    expect(toHtml(state, { print: true })).not.toContain('K7')
  })
})
