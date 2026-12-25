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

it('sagt, welcher Fachbereich eine Antwort noch braucht, und mahnt es beim Prüfen an', async () => {
  const { answer, call } = inbox(ANSWERS)
  expect((await answer()).out).toContain('\nAn bau weitergeben: Antwort „drucker“\n')
  expect((await call(['pruefen'])).out).toContain('Die Antwort auf „drucker“ fehlt noch in der Laufdatei von bau')
})

describe('Mehrere Fassungen einer Antwort', () => {
  const own = (text: string, version: number, more: object = {}) =>
    line('dauer', version, { question: 'Wie lange?', choice: 'eigene', text, ...more })

  it('zählt nur die neueste, egal in welcher Reihenfolge, und quittiert sie einmal', async () => {
    const { answer, read } = inbox(own('60 Tage', 3), own('10 Tage', 1), own('60 Tage', 3))
    const { out } = await answer()
    expect(read().questions[0].answer).toBe('60 Tage')
    expect(JSON.parse(out.split('\n').at(-1) ?? '')).toMatchObject([{ path: 'answers/dauer', ifVersion: 3 }])
  })

  it('kommt nicht aus einem alten Export wieder, wenn die neue schon quittiert ist', async () => {
    const { answer, read } = inbox(own('10 Tage', 1), own('10 Tage', 2, { gelesen }))
    expect((await answer()).out).toBe('Nichts Neues in 2 Dokumenten.')
    expect(read().questions[0]).not.toHaveProperty('answer')
  })

  it('ersetzt keine andere, die schon eingetragen ist, sondern nennt beide', async () => {
    const { answer, call, read } = inbox(own('HP', 1))
    await call(['frage', 'dauer', '--antwort', 'Im Chat: Epson'])
    const { out } = await answer()
    expect(read().questions[0].answer).toBe('Im Chat: Epson')
    expect(out).toContain('Antwort „dauer“: HP (Nicht eingetragen, es gilt schon: Im Chat: Epson)')
    expect(out).toContain('Soll die neue gelten: frage dauer --antwort')
  })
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

  it('nennt Dokumente, die es nicht versteht, statt sie zu verschweigen', async () => {
    const noText = JSON.stringify({ id: 'dauer', data: { question: 'Wie lange?', at } })
    const { out } = await inbox(`${STEER}${noText}\n${line('kaputt!', 1, { text: 'x' })}`).answer()
    expect(out).toContain('Tempo: Alles anhalten')
    expect(out).toContain('2 Dokumente nicht verstanden: dauer, kaputt!')
  })

  it('lehnt eine Datei ab, die nicht aus der Datenbank kommt, aber keine leere Sammlung', async () => {
    for (const text of ['{"foo":1}', 'Hallo'])
      expect(await inbox(text).answer()).toMatchObject({
        err: expect.stringContaining('export-0.txt enthält kein Dokument der Datenbank'),
        exitCode: 1
      })
    for (const text of ['[]', '{"docs":[]}', '{"count":0}']) expect((await inbox(text).answer()).exitCode).toBe(0)
  })

  it('sagt es, wenn nichts Neues da ist oder die Datei fehlt', async () => {
    expect((await inbox('').answer()).out).toBe('Nichts Neues in 0 Dokumenten.')
    expect((await workshop(RUN).call(['antworten', 'weg.txt'])).err).toBe('weg.txt gibt es nicht.')
    expect((await workshop(RUN).call(['antworten'])).exitCode).toBe(2)
  })
})
