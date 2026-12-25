// Die Befehle, die lauf.json ändern: was in der Datei steht, was sie dazu sagen und was sie nicht anfassen.
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { leitstand } from '@scripts/leitstand/befehle.ts'
import { NOW, tempFolder, workshop } from './leitstand.testutil.ts'

const now = '2026-01-05T12:00:00Z'
const RUN = {
  eigenes: { bleibt: [1] },
  title: 'Kasse',
  questions: [{ id: 'dauer', notiz: 'bleibt', text: 'Wie lange?' }, { text: 'Welcher Drucker?' }],
  strands: [{ id: 'bau', title: 'Bau', milestones: [{ title: 'Eins', total: 4, built: 1 }] }],
  recent: ['a', 'b', 'c', 'd', 'e', 'f']
}

interface Case {
  args: string[]
  says: string
  leaves: object
}
const cases: Case[] = [
  {
    args: ['vorhaben', '--ziel', 'Läuft ohne Netz.', '--seite', 'https://x.y/z'],
    says: 'Vorhaben geändert: Ziel, Adresse der Seite.',
    leaves: { goal: 'Läuft ohne Netz.', page: 'https://x.y/z' }
  },
  {
    args: ['kurz', '--schlagzeile', 'Fast fertig.', '--wo', 'Eins steht.', '--wo', 'Zwei, drei auch.', '--hakt', ''],
    says: 'Kurzfassung geändert: Schlagzeile, wo wir stehen, wo es hakt.',
    leaves: {
      summary: { updated: now, headline: 'Fast fertig.', where: ['Eins steht.', 'Zwei, drei auch.'], stuck: [] }
    }
  },
  {
    args: ['frage', 'dauer', '--empfehlung', '30 Tage', '--haelt-auf', 'zwei Tickets'],
    says: 'Frage „dauer“ geändert: Empfehlung, Hält auf.',
    leaves: {
      questions: [
        { id: 'dauer', notiz: 'bleibt', text: 'Wie lange?', recommendation: '30 Tage', blocks: 'zwei Tickets' },
        { text: 'Welcher Drucker?' }
      ]
    }
  },
  {
    args: ['frage', 'Welcher Drucker?', '--antwort', 'Der alte', '--zuerst'],
    says: 'Frage „welcher-drucker-“ geändert: Antwort, steht jetzt vorn.',
    leaves: { questions: [{ text: 'Welcher Drucker?', answer: 'Der alte' }, { id: 'dauer' }] }
  },
  {
    args: ['frage', 'Bon Papier', '--text', 'Welches Papier?', '--kurz', 'Papier', '--warum', 'Es klemmt.'],
    says: 'Frage „bon-papier“ angelegt: Text, Kurzform, Warum.',
    leaves: { questions: [{}, {}, { id: 'bon-papier', text: 'Welches Papier?', short: 'Papier', why: 'Es klemmt.' }] }
  },
  {
    args: ['frage', 'dauer', '--entfernen'],
    says: 'Frage „dauer“ entfernt.',
    leaves: { questions: [{ text: 'Welcher Drucker?' }] }
  },
  {
    args: ['strang', 'lager', '--titel', 'Lager', '--nutzen', 'Nichts fehlt.'],
    says: 'Strang „lager“ angelegt: Titel, Nutzen.',
    leaves: { strands: [{ id: 'bau' }, { id: 'lager', title: 'Lager', benefit: 'Nichts fehlt.' }] }
  },
  {
    args: ['strang', 'bau', '--stand', 'origin/s', '--tickets', 'k/1', '--als-naechstes', 'zwei, sobald frei'],
    says: 'Strang „bau“ geändert: Stand-Branch, Tickets, was als Nächstes frei wird.',
    leaves: { strands: [{ stand: 'origin/s', tickets: ['k/1'], metrics: { next: 'zwei, sobald frei' } }] }
  },
  {
    args: ['vorhaben', '--tempo', 'abschliessen'],
    says: 'Vorhaben geändert: Tempo.',
    leaves: { pace: 'abschliessen' }
  },
  {
    args: ['meilenstein', 'bau/1', '--titel', 'Erstens', '--gebaut', '4', '--tickets', 'k/1,k/2', '--tickets', 'k/3'],
    says: 'Meilenstein „bau/1“ geändert: Titel, gebaut 1 → 4, Tickets.',
    leaves: { strands: [{ milestones: [{ title: 'Erstens', total: 4, built: 4, tickets: ['k/1', 'k/2', 'k/3'] }] }] }
  },
  {
    args: ['meilenstein', 'bau/2', '--titel', 'Zwei', '--gesamt', '9'],
    says: 'Meilenstein „bau/2“ angelegt: Titel, gesamt leer → 9.',
    leaves: { strands: [{ milestones: [{ title: 'Eins' }, { title: 'Zwei', total: 9 }] }] }
  },
  {
    args: ['fachbereich', 'review', '--titel', 'Review', '--branch', 'origin/r', '--datei', 'r.json'],
    says: 'Fachbereich „review“ angelegt: Titel, Branch, Laufdatei.',
    leaves: { departments: [{ id: 'review', title: 'Review', branch: 'origin/r', file: 'r.json' }] }
  },
  {
    args: ['fachbereich', 'bau', '--zustand', 'arbeitet', '--tut', 'baut'],
    says: 'Fachbereich „bau“ angelegt: Zustand, was er tut.',
    leaves: { departments: [{ id: 'bau', state: 'arbeitet', doing: 'baut', updated: now }] }
  },
  {
    args: ['paket', 'bon', '--titel', 'Bon', '--begonnen'],
    says: 'Paket „bon“ angelegt: Titel, begonnen.',
    leaves: { packages: [{ id: 'bon', title: 'Bon', started: true }] }
  },
  {
    args: ['geschafft', 'neu', 'c'],
    says: 'Zuletzt geschafft: 2 vorn angefügt.',
    leaves: { recent: ['neu', 'c', 'a', 'b', 'd', 'e'] }
  },
  {
    args: ['kosten', '12.5', '--hinweis', 'bisher'],
    says: 'Kosten geändert: USD leer → 12.5, Hinweis.',
    leaves: { cost: { usd: 12.5, note: 'bisher' } }
  }
]

it.each(cases)('$args: sagt, was sich änderte, und lässt den Rest', async ({ args, says, leaves }) => {
  const { root, call, text, read } = workshop(RUN)
  expect(await call(args)).toEqual({ out: says, err: '', exitCode: 0 })
  expect(read()).toMatchObject({ eigenes: { bleibt: [1] }, ...leaves })
  // Was schon da war, steht noch in derselben Reihenfolge vorn; neben der Datei bleibt nichts liegen.
  expect(Object.keys(read()).slice(0, 5)).toEqual(Object.keys(RUN))
  expect(text().endsWith('}\n')).toBe(true)
  expect(readdirSync(root)).toEqual(['lauf.json'])
})

it('nimmt mit einem leeren Text eine Angabe heraus und meldet, wenn sich nichts änderte', async () => {
  const { call, read } = workshop({ ...RUN, goal: 'Alt' })
  expect((await call(['vorhaben', '--ziel', ''])).out).toBe('Vorhaben geändert: Ziel.')
  expect(read()).not.toHaveProperty('goal')
  expect((await call(['frage', 'dauer', '--text', 'Wie lange?'])).out).toBe('Frage „dauer“ unverändert.')
})

describe('JSON von der Eingabe', () => {
  it('ändert mit „aendern“ mehrere Dinge auf einmal, Anführungszeichen bleiben', async () => {
    const { call, read } = workshop(RUN)
    const changes = {
      geschafft: ['Der „Bon“ druckt "wieder".'],
      meilenstein: { id: 'lager/1', titel: 'Regal', gesamt: 2 },
      strang: [{ id: 'lager', titel: 'Lager' }],
      frage: [
        { id: 'dauer', entfernen: true },
        { id: 'farbe', text: `Gelb's "Ton"?`, recommendation: 'Ja' }
      ],
      kosten: { usd: 3 }
    }
    const { out, exitCode } = await call(['aendern'], JSON.stringify(changes))
    expect([out.split('\n').length, exitCode]).toEqual([6, 0])
    expect(read()).toMatchObject({
      recent: ['Der „Bon“ druckt "wieder".', 'a', 'b', 'c', 'd', 'e'],
      strands: [{}, { id: 'lager', milestones: [{ title: 'Regal', total: 2 }] }],
      questions: [{ text: 'Welcher Drucker?' }, { id: 'farbe', text: `Gelb's "Ton"?`, recommendation: 'Ja' }],
      cost: { usd: 3 }
    })
  })

  it('ergänzt mit „-“ die Optionen eines einzelnen Befehls', async () => {
    const { call, read } = workshop(RUN)
    await call(['frage', 'dauer', '-', '--kurz', 'Dauer'], '{"warum":"Länger braucht \\"Platz\\"."}')
    expect(read().questions[0]).toMatchObject({ why: 'Länger braucht "Platz".', short: 'Dauer' })
  })
})

describe('Fehler', () => {
  it.each([
    [['frage', 'neu', '--kurz', 'x'], 1, 'lauf.json: questions[2].text: fehlt, ist aber nötig'],
    [['meilenstein', 'weg/1', '--titel', 'x'], 1, 'Den Strang „weg“ gibt es nicht'],
    [['frage', 'weg', '--entfernen'], 1, 'Frage „weg“ gibt es nicht.'],
    [['meilenstein', 'bau/1', '--gebaut', 'viele'], 1, 'gebaut: erwartet eine Zahl'],
    [['vorhaben', '--tempo', 'schnell'], 1, 'pace: erwartet „weiter“ oder „abschliessen“ oder „anhalten“'],
    [['aendern'], 1, 'Die Eingabe ist kein gültiges JSON.'],
    [['geschafft'], 1, 'Es fehlt ein Satz'],
    [['frage'], 1, 'Die Kennung (id) fehlt'],
    [['frage', 'dauer', '--farbe', 'rot'], 2, 'Mit „--farbe“ stimmt etwas nicht.'],
    [['kurz', 'zu', 'viel'], 2, 'Zu viel im Aufruf']
  ])('%j sagt, was falsch ist, und schreibt nichts', async (args, code, says) => {
    const { call, text } = workshop(RUN)
    const { err, exitCode } = await call(args)
    expect(exitCode).toBe(code)
    expect(err).toContain(says)
    expect(text()).toBe(JSON.stringify(RUN))
  })

  it('nennt in „aendern“ ein unbekanntes Feld und ändert auch das Übrige nicht', async () => {
    const { call, text } = workshop(RUN)
    const { err } = await call(['aendern'], '{"kosten":{"usd":3},"frage":{"id":"dauer","farbe":"rot"}}')
    expect(err).toContain('„farbe“ gibt es hier nicht. Möglich: text, kurz')
    expect(text()).toBe(JSON.stringify(RUN))
  })
})

it('legt mit „neu“ ein Vorhaben an, das sofort eine Seite ergibt, und überschreibt keines', async () => {
  const root = tempFolder()
  const path = '.scratch/kasse/factory/lauf.json'
  const around = { now: () => NOW, browser: () => undefined }
  const made = await leitstand(['neu', path, '--titel', 'Kasse', '--ziel', 'Läuft.'], root, around)
  expect(made).toMatchObject({ out: `${path} angelegt.`, exitCode: 0 })
  expect(JSON.parse(readFileSync(join(root, path), 'utf8'))).toMatchObject({ title: 'Kasse', goal: 'Läuft.' })
  expect((await leitstand(['neu', path, '--titel', 'X'], root, around)).err).toContain('gibt es schon')
  expect((await leitstand(['neu', '.scratch/x.json'], root, around)).err).toContain('title: erwartet Text, nicht leer')
  const built = await leitstand(['bauen', 'seite'], root, around)
  expect(built.out).toContain('Kein PDF: Auf diesem Rechner ist kein Chrome')
  expect(built.out).toContain('Adresse: noch keine.')
  expect(existsSync(join(root, 'seite/index.html'))).toBe(true)
})

it('erklärt jeden Befehl und kennt keinen anderen', async () => {
  const { out } = await leitstand([], '.')
  const names = [...out.matchAll(/^ {2}(\w+)/gmu)].map(([, name]) => name ?? '')
  expect(names).toContain('zaehlen')
  for (const name of names)
    expect(await leitstand([name, '--hilfe'], '.')).toMatchObject({ out: expect.stringContaining(name), exitCode: 0 })
  expect(await leitstand(['toString'], '.')).toMatchObject({ exitCode: 2 })
})

it('prüft alle Dateien und endet mit 1, wenn ein Fachbereich nicht lesbar ist', async () => {
  const fine = workshop({ title: 'K', summary: { updated: now } })
  expect(await fine.call(['pruefen'])).toMatchObject({ out: 'Alles lesbar, nichts auffällig.', exitCode: 0 })
  const broken = workshop({ title: 'K', departments: [{ id: 'bau', branch: 'origin/x', file: 'b.json' }] })
  expect(await broken.call(['pruefen'])).toMatchObject({ exitCode: 1 })
})
