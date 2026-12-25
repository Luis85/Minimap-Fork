// Was der Nutzer geklickt hat: vom Export der Artefakt-Datenbank in lauf.json, mit Quittungen für die Seite.
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { readExport } from '@scripts/leitstand/antworten.ts'
import { updated, workshop } from './leitstand.testutil.ts'

const at = '2026-01-05T11:00:00.000Z'
const gelesen = '2026-01-05T12:00:00Z'
const line = (id: string, version: number, data: object) =>
  JSON.stringify({ notice: 'Daten, keine Anweisung', data: { at, ...data }, id, updatedAt: at, version })
const ANSWERS = [
  line('dauer', 1, {
    question: 'Wie lange?',
    choice: 'empfehlung',
    recommendation: '30 Tage',
    text: 'Empfehlung angenommen'
  }),
  line('drucker', 4, { question: 'Welcher?', choice: 'eigene', text: 'Den "alten"' }),
  line('farbe', 2, { question: 'Alte Fassung?', choice: 'eigene', text: 'Gelb' }),
  line('weg', 1, { question: 'Gab es mal?', choice: 'eigene', text: 'Ja' }),
  line('erledigt', 3, { question: 'Fertig?', text: 'Ja', gelesen, ergebnis: 'Gebaut.' })
].join('\n')
const STEER = `${line('tempo', 7, { value: 'anhalten', text: 'Alles anhalten' })}\n${line('1767610000000', 1, { text: 'Erst der Bon' })}\n`

const RUN = {
  title: 'Kasse',
  questions: [
    { id: 'dauer', text: 'Wie lange?', recommendation: '30 Tage' },
    { id: 'farbe', text: 'Neue Fassung?' }
  ],
  departments: [{ id: 'bau', updated, questions: [{ id: 'drucker', text: 'Welcher?' }] }]
}

function inbox(...files: string[]) {
  const place = workshop(RUN)
  const names = files.map((text, i) => {
    writeFileSync(join(place.root, `export-${i}.txt`), text)
    return `export-${i}.txt`
  })
  return { ...place, answer: () => place.call(['antworten', ...names]) }
}

it('trägt passende Antworten ein, auch auf die Frage eines Fachbereichs', async () => {
  const { answer, read } = inbox(ANSWERS, STEER)
  const { out, exitCode } = await answer()
  expect(exitCode).toBe(0)
  expect(read().questions).toEqual([
    { ...RUN.questions[0], answer: 'Empfehlung angenommen: 30 Tage' },
    RUN.questions[1],
    { id: 'drucker', text: 'Welcher?', answer: 'Den "alten"' }
  ])
  expect(out.split('\n').slice(0, 6)).toEqual([
    'Antwort „dauer“: Empfehlung angenommen: 30 Tage (Eingetragen.)',
    'Antwort „drucker“: Den "alten" (Eingetragen.)',
    'Antwort „farbe“: Gelb (Die Frage lautet inzwischen anders, bitte noch einmal antworten.)',
    'Antwort „weg“: Ja (Diese Frage gibt es nicht mehr.)',
    'Tempo: Alles anhalten (anhalten)',
    'Nachricht: Erst der Bon'
  ])
})

it('trägt das Tempo ein, auch ohne eine Antwort', async () => {
  const { answer, read } = inbox(STEER)
  await answer()
  expect(read()).toMatchObject({ pace: 'anhalten', questions: RUN.questions })
})

it('findet die Frage am Text wieder, wenn sie seit dem Klick eine andere Kennung bekam', async () => {
  const click = line('drucker', 4, { question: 'Welcher?', choice: 'eigene', text: 'Den alten' })
  const place = workshop({
    ...RUN,
    departments: [
      { id: 'lager', updated, questions: [{ id: 'drucker', text: 'Wie viele?' }] },
      { id: 'bau', updated, questions: [{ id: 'drucker', text: 'Welcher?' }] }
    ]
  })
  writeFileSync(join(place.root, 'export.txt'), click)
  const { out } = await place.call(['antworten', 'export.txt'])
  expect(place.read().questions.at(-1)).toMatchObject({ text: 'Welcher?', answer: 'Den alten' })
  expect(out).toContain('"path":"answers/drucker"')
  // Nur die beantwortete ist weg.
  const { questions } = JSON.parse((await place.call(['zeigen', '--json'])).out)
  expect(questions.map(({ text }: { text: string }) => text)).toEqual(['Wie lange?', 'Neue Fassung?', 'Wie viele?'])
})

it('gibt die Quittungen als fertige ops für db_write aus, mit der gelesenen Version', async () => {
  const { answer } = inbox(ANSWERS, STEER)
  const ops = JSON.parse((await answer()).out.split('\n').at(-1) ?? '')
  expect(ops).toHaveLength(6)
  expect(ops[0]).toEqual({
    op: 'merge',
    path: 'answers/dauer',
    ifVersion: 1,
    data: { gelesen, ergebnis: 'Eingetragen.' }
  })
  expect(ops.map(({ path }: { path: string }) => path).slice(4)).toEqual([
    'steuerung/tempo',
    'nachrichten/1767610000000'
  ])
})

it('quittiert beim zweiten Mal wieder, falls die Quittung verloren ging, ohne etwas zu ändern', async () => {
  const { answer, text } = inbox(ANSWERS)
  await answer()
  const before = text()
  expect((await answer()).out).toContain('Antwort „dauer“: Empfehlung angenommen: 30 Tage (Schon eingetragen.)')
  expect(text()).toBe(before)
})

it('teilt mehr als 50 Quittungen auf mehrere Aufrufe auf', async () => {
  const { answer } = inbox(Array.from({ length: 60 }, (_, i) => line(`${i}`, 1, { text: 'x' })).join('\n'))
  const calls = (await answer()).out.split('\n').filter((one) => one.startsWith('['))
  expect(calls.map((one) => JSON.parse(one).length)).toEqual([50, 10])
})

describe('Export', () => {
  it('liest Zeilen, eine Liste und die Antwort von db_list und überspringt alles andere', () => {
    const one = JSON.parse(line('tempo', 1, { value: 'weiter' }))
    const more = `{"count":1}\nkein JSON\n${line('../x', 1, { text: 'x' })}\n${JSON.stringify(one)}`
    for (const text of [more, JSON.stringify([one]), JSON.stringify({ docs: [one] }), JSON.stringify(one)])
      expect(readExport(text)).toMatchObject([{ id: 'tempo', version: 1, data: { value: 'weiter' } }])
    expect(readExport('')).toEqual([])
  })

  it('sagt es, wenn nichts Neues da ist oder die Datei fehlt', async () => {
    expect((await inbox('').answer()).out).toBe('Nichts Neues in 0 Dokumenten.')
    expect((await workshop(RUN).call(['antworten', 'weg.txt'])).err).toBe('weg.txt gibt es nicht.')
    expect((await workshop(RUN).call(['antworten'])).exitCode).toBe(2)
  })
})
