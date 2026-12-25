// Was der Leitstand zum Prozess sagt und zeichnet: Sätze, Seite, Bericht und Terminal.
import { execFileSync } from 'node:child_process'
import { writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { rolldown } from 'rolldown'
import { describe, expect, it } from 'vitest'
import { processLines, viewOf } from '@scripts/leitstand/prozess-saetze.ts'
import { processAppendix, processHtml } from '@scripts/leitstand/prozess-seite.ts'
import { processCss } from '@scripts/leitstand/prozess-stil.ts'
import { duration, gapText, limitText, moment, spreadText } from '@scripts/leitstand/prozess-worte.ts'
import { LIMITS } from '@scripts/leitstand/prozess-schwellen.ts'
import {
  at,
  BUILD,
  BUILD_KEY,
  building,
  delivered,
  example,
  processIn,
  reviewed,
  type Scene,
  shot
} from './prozess.testutil.ts'
import { tempFolder } from './leitstand.testutil.ts'

const plain = (text: string): string => text.replace(/\u00A0/gu, ' ')
const MIN = 60_000
/** Im Bericht samt dem Anhang, der dort am Ende steht. */
function page(scene: Scene, print = false): string {
  const view = viewOf(processIn(scene), { print })
  return plain(processHtml(view, { print }) + (print ? processAppendix(view) : ''))
}
const lines = (scene: Scene, print = false): string => processLines(viewOf(processIn(scene), { print })).join('\n')
const asking = (part: object = {}): Scene => ({
  now: at(4),
  lead: [
    shot(0, {}),
    shot(1, {
      questions: [{ id: 'q', short: 'Darf <b>das</b>?', text: 'Darf das wirklich?', blocks: 'alles' }],
      ...part
    }),
    shot(2, {
      questions: [{ id: 'q', short: 'Darf <b>das</b>?', text: 'Darf das wirklich?', blocks: 'alles' }],
      ...part
    })
  ]
})

describe('Worte', () => {
  it('schreiben Dauern und Zeitpunkte selbst', () => {
    const said = [0, 59 * 1000, MIN, 60 * MIN, 113.9 * MIN, 1440 * MIN, 3000 * MIN].map((ms) => plain(duration(ms)))
    expect(said).toEqual([
      'unter 1 Min.',
      'unter 1 Min.',
      '1 Min.',
      '1 Std.',
      '1 Std. 53 Min.',
      '1 Tag',
      '2 Tage 2 Std.'
    ])
    expect(moment(Date.parse('2026-03-29T01:59:59+02:00'))).toBe('28.03.2026, 23:59 UTC')
  })
  it('nennen unter drei Werten nur die Werte', () => {
    expect(spreadText({ values: [] })).toBe('noch kein Wert')
    expect(plain(spreadText({ values: [MIN, 2 * MIN] }))).toBe('bisher 1 Min. und 2 Min.')
    expect(plain(spreadText({ values: [MIN, 2 * MIN, 9 * MIN], median: 2 * MIN }))).toBe(
      'Median 2 Min. aus 3 Werten, von 1 Min. bis 9 Min.'
    )
  })
  it('rechnen in den Schwellen ein, was die Laufdatei erlaubt', () => {
    const allowed = { maxUnreviewed: 1, staleHours: 1.5 }
    expect(limitText('load', LIMITS.load, allowed)).toBe(
      'Bei mehr als 1 Paket stockt es, bei mehr als 2 Paketen steht es.'
    )
    expect(plain(limitText('departments', LIMITS.departments, allowed))).toContain('mehr als 1 Std. 30 Min. stockt')
    expect(plain(limitText('released', { slow: 24, stop: 51 }, allowed))).toBe(
      'Ab 1 Tag stockt es, ab 2 Tagen 3 Std. steht es.'
    )
    expect(limitText('rework', { slow: 1, stop: 5 }, allowed)).toBe('Ab 1 Runde stockt es, ab 5 Runden steht es.')
  })
  it('sagen zu jeder Lücke, was sie bedeutet', () => {
    expect(gapText({ reason: 'unknown-branch', branches: ['a', 'b'] })).toContain('a, b')
    expect(gapText({ reason: 'no-snapshots' })).toContain('nur, was jetzt ist')
    expect(gapText({ reason: 'shallow' })).toContain('flach')
    expect(gapText({ reason: 'unreadable', count: 1 })).toMatch(/^1 Schnappschuss war/u)
    expect(gapText({ reason: 'rewritten', count: 2 })).toMatch(/^2 Schnappschüsse tragen/u)
  })
})

describe('Die Seite', () => {
  it('zeigt Wort, Engpass mit Wort und Form, Fluss und Rückschleife', () => {
    const html = page(example())
    expect(html).toMatch(
      /<svg class="mark"[^>]*aria-hidden="true">.*<strong>Stockt\.<\/strong> Es hält auf: Warten auf dich/u
    )
    expect(html).toContain('<strong>Engpass: Prüfung.</strong> 3 gelieferte Pakete warten auf die Prüfung')
    expect(html.match(/class="station tight"/gu)).toHaveLength(1)
    expect(html).toContain('Zurück in die Behebung: 2 Runden')
    expect(html).toContain('2 wegen eines Befunds oder Urteils, 1 durch einen neuen Stand')
    expect(html.match(/<li class="station/gu)).toHaveLength(6)
    expect(html).not.toMatch(/undefined|NaN|\.\. /u)
  })
  it('hat höchstens sechs offene Kennzahlen und klappt den Rest ein, der Bericht klappt nichts ein', () => {
    const [open = '', folded = ''] = page(example()).split('<details>')
    expect(open.match(/<dt>/gu)).toHaveLength(5)
    expect(folded).toContain('Was die Kennzahlen bedeuten')
    expect(page(example(), true)).not.toContain('<details>')
    expect(page(example(), true)).toContain('Was die Kennzahlen bedeuten')
  })
  it('nennt den Nutzer als Engpass, maskiert seine Frage und springt zu ihr', () => {
    const html = page(asking())
    expect(html).toContain('Beantworte zuerst „Darf &lt;b&gt;das&lt;/b&gt;?“. Am Zug: du.')
    expect(html).toContain('<a href="#frage-q">1 Frage hält etwas auf</a> <strong class="chip">')
    expect(html).not.toContain('<b>das')
  })
  it('sagt neben „läuft“, von wem etwas fehlt, und sagt es nicht, wenn alle schweigen', () => {
    const departments = [
      { id: 'bau', title: 'Bau <i>', ...BUILD },
      { id: 'weg', title: 'Weg', branch: 'beispiel/weg', file: 'factory/weg.json' }
    ]
    const files = { [BUILD_KEY]: [{ at: at(0), content: { updated: at(0) } }] }
    const lead = [shot(0, { departments }), shot(3, { departments, packages: [building('a')] })]
    const said = page({ now: at(4), lead, files })
    expect(said).toContain('<strong>Läuft.</strong> Soweit zu sehen, wartet nichts länger, als es soll.')
    expect(said).toContain('Zu lange still: Bau &lt;i&gt;. Nicht zu lesen: Weg.')
    expect(page({ now: at(8), lead, files })).toContain(
      '<strong>Noch keine Aussage.</strong> Seit 5 Std. hat sich in keiner Laufdatei etwas geändert.'
    )
    expect(page({ now: at(1), lead: [shot(0, {})] })).toContain('Gerade ist nichts in Arbeit.')
  })
  it('nennt neben „läuft“ die schweren Befunde und misst sie am Alter, nicht an der Zahl', () => {
    const finding = (id: string, severity: string) => ({ id, severity, title: id, package: 'a', owner: 'bau' })
    const said = (...findings: object[]) => {
      const now = { packages: [building('a')], findings }
      return page({ now: at(2), lead: [shot(0, {}), shot(1.5, now), shot(1.6, now)] })
    }
    const many = said(finding('F1', 'P1'), finding('F2', 'P1'), finding('F3', 'P0'))
    expect(many).toContain(
      '<strong>Läuft.</strong> Nichts wartet länger, als es soll. 3 schwere Befunde sind offen, davon 1 sehr schwer, seit 30 Min. der älteste.'
    )
    expect(many).toContain('<dt>Alter schwerer Befunde</dt><dd>der älteste sehr schwere: 30 Min.')
    expect(many).toContain('<small>offen: 1 sehr schwer, 2 schwer</small>')
    expect(said(finding('F1', 'P1'))).toContain('1 schwerer Befund ist seit 30 Min. offen.')
    expect(said()).not.toMatch(/schwere Befunde sind|schwerer Befund ist/u)
  })
  it('färbt „Warten auf dich“ erst, wenn eine Antwort zu lange fehlt: Gelb steht schon oben', () => {
    const asked = (part: object, now = 4) =>
      page({ now: at(now), lead: [shot(0, {}), shot(1, { questions: [{ text: 'Was?', ...part }] })] })
    expect(asked({})).toContain('class="turn"')
    expect(asked({ blocks: 'alles' })).toContain('class="turn you"')
    expect(asked({ blocks: 'alles' }, 2)).toContain('class="turn"')
    expect(asked({ blocks: 'nichts' })).toContain('Gerade hält keine Frage etwas auf')
  })
  it('schreibt keine Steuerzeichen ins Terminal', () => {
    const packages = [{ ...building('a'), title: 'Rot \u001b[31m' }]
    expect(lines({ now: at(9), lead: [shot(0, {}), shot(1, { packages }), shot(2, { packages })] })).toMatch(
      /„Rot \[31m/u
    )
  })
  it('spricht im Bericht niemanden an', () => {
    for (const scene of [asking(), asking({ pace: 'anhalten' }), example()])
      expect(page(scene, true)).not.toMatch(/\b(?:du|dich|dir|dein\w*|beantworte)\b/iu)
    expect(page(asking({ pace: 'anhalten' }))).toContain('Du hast alles angehalten')
  })
  it('zeichnet höchstens zwölf Kästchen, die in Behebung hohl', () => {
    const packages = Array.from({ length: 20 }, (_, n) => (n ? delivered(`p${n}`) : reviewed('p0', 1, 'hält')))
    const html = page({ now: at(2), lead: [shot(1, { packages })] })
    expect(html.match(/<i><\/i>/gu)).toHaveLength(12)
    const two = page({ now: at(2), lead: [shot(1, { packages: packages.slice(0, 2) })] })
    expect(two).toContain('<i></i><i class="f"></i>')
  })
  it('bleibt ohne Verlauf und bei passenden wie unpassenden Schwellen ehrlich', () => {
    const current = { title: 'Kasse', packages: [building('a')], processLimits: { bau: 1 } }
    const html = page({ now: at(2), lead: [], current })
    expect(html).toContain('<strong>Noch keine Aussage.</strong>')
    expect(html).toContain('am längsten unbekannt lange')
    expect(html).toContain('es gelten die Vorgaben: bau.')
  })
})

it('Das Terminal sagt in Worten dasselbe wie die Seite', () => {
  const said = lines(example())
  const html = page(example()).replace(/<[^>]+>/gu, '\n')
  const parts = said.split('\n').flatMap((line) => line.replace(/^(?:## |- )/u, '').split(/; |, /u))
  expect(parts.length).toBeGreaterThan(30)
  expect(said).toContain('- 4 gebaut, 3 in Prüfung, am längsten 6 Std. 30 Min., 1 in Behebung')
  for (const line of viewOf(processIn(example())).metrics.flatMap((one) => [one.label, one.value, ...one.details])) {
    expect(plain(html)).toContain(plain(line).replaceAll('"', '&quot;'))
    expect(said).toContain(plain(line))
  }
})

it('Das Terminal setzt keinen Punkt vor ein Semikolon, wenn alle Fragen beantwortet sind', () => {
  const asked = { id: 'q', text: 'Darf das?', blocks: 'x' }
  const lead = [shot(0, {}), shot(1, { questions: [asked] }), shot(2, { questions: [{ ...asked, answer: 'Ja' }] })]
  expect(lines({ now: at(3), lead })).toContain('Gerade hält keine Frage etwas auf; bis zur Antwort')
})

it('Eine Frage, die nichts mehr aufhält, gilt nicht als beantwortet', () => {
  const asked = { id: 'q', text: 'Darf das?', blocks: 'x' }
  const lead = [
    shot(0, {}),
    shot(1, { questions: [asked] }),
    shot(2, { questions: [{ ...asked, blocks: 'nichts, das geht auch so' }] })
  ]
  expect(processIn({ now: at(3), lead }).waits.user.dwell.values).toEqual([])
  expect(lines({ now: at(3), lead })).not.toContain('bis zur Antwort')
})

it('Ein einziger Gang zurück in die Behebung macht noch kein „am häufigsten“', () => {
  const held = [1, 2, 3].map((n) => shot(n, { packages: [reviewed('a', n, 'hält')] }))
  expect(lines({ now: at(3), lead: held.slice(0, 2) })).toContain('1 wegen eines Befunds')
  expect(lines({ now: at(3), lead: held.slice(0, 2) })).not.toContain('am häufigsten')
  expect(plain(lines({ now: at(4), lead: held }))).toContain('am häufigsten zurück in die Behebung: „a“, 2 Mal')
})

it('Das Aussehen nimmt nur Farben, die die Seite schon hat', () => {
  expect(processCss.replace(/var\(--(?:bg|ink|dim|plane|rest|built|proven|you|on)\)/gu, '')).not.toMatch(
    /#[0-9a-f]{3}|var\(|rgb/u
  )
})

describe('Gleiche Daten, gleiche Seite', () => {
  it('auch beim zweiten Mal', () => {
    expect(page(example())).toBe(page(example()))
  })

  it('auch mit anderer Zeitzone und Sprache des Rechners', async () => {
    const folder = tempFolder()
    const root = resolve(import.meta.dirname, '../../../..')
    const entry = join(folder, 'probe.ts')
    const from = (file: string) => JSON.stringify(join(root, 'scripts/leitstand', file))
    writeFileSync(
      entry,
      `import { courseOf } from ${from('verlauf.ts')}
import { processOf } from ${from('prozess.ts')}
import { viewOf, processLines } from ${from('prozess-saetze.ts')}
import { processHtml } from ${from('prozess-seite.ts')}
const scene = JSON.parse(process.argv[2])
const now = Date.parse(scene.now)
const read = (shots) => shots.map(({ at, content }) => ({ at: Date.parse(at), rewritten: false, text: JSON.stringify(content) }))
const reader = { isShallow: () => false, read: (places) => places.map(({ ref, file }) => read(ref === 'lead' ? scene.lead : scene.files[ref + ':' + file])) }
const course = courseOf({ ref: 'lead', file: 'x' }, reader, now)
const { run, departments } = course.moments.at(-1)
const view = viewOf(processOf(course, run, departments, now))
console.log(new Date(now).toString() + '|' + processHtml(view) + processLines(view).join('\\n'))`
    )
    const bundle = await rolldown({
      input: entry,
      platform: 'node',
      resolve: { modules: [join(root, 'node_modules')] }
    })
    const file = join(folder, 'probe.mjs')
    await bundle.write({ file, format: 'esm', codeSplitting: false })
    const run = (TZ: string, LANG: string) => {
      const env = { ...process.env, TZ, LANG, LC_ALL: LANG }
      const out = execFileSync(process.execPath, [file, JSON.stringify(example())], { encoding: 'utf8', env })
      const cut = out.indexOf('|')
      return { clock: out.slice(0, cut), said: out.slice(cut) }
    }
    const [here, there] = [run('UTC', 'de_DE.UTF-8'), run('Pacific/Auckland', 'ar_EG.UTF-8')]
    expect(there.clock).not.toBe(here.clock)
    expect(there.said).toBe(here.said)
  })
})
