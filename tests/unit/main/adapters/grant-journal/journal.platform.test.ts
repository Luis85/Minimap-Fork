/** Das Journal der Erteilungen auf der Platte (agenten-zugriff/45): nur angehängt, drehen, kaputte und neuere Zeilen. */
import {
  appendFileSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { fileGrantJournal } from '@src/main/adapters/grant-journal'
import { granted, grantJournalConformance } from '@tests/grant-journal/conformance'

let root = ''
const folder = () => join(root, 'agent-api')
const path = (number = 1) => join(folder(), `grants-000${number}.jsonl`)
const bytes = (number = 1) => readFileSync(path(number), 'utf8')
const holders = (journal = fileGrantJournal(folder())) => {
  const read = journal.read()
  if ('reason' in read) throw new Error(read.reason)
  return read.entries.map((entry) => ('holder' in entry ? entry.holder : entry.kind))
}

beforeEach(() => void (root = mkdtempSync(join(tmpdir(), 'grant-journal-'))))
afterEach(() => rmSync(root, { recursive: true, force: true }))

grantJournalConformance('fileGrantJournal', () => fileGrantJournal(folder()))

describe('Dateien des Journals der Erteilungen', () => {
  it('eine Zeile je Eintrag, mit Fassung und Nummer; andere Dateien im Ordner bleiben unbeachtet', () => {
    mkdirSync(folder())
    writeFileSync(join(folder(), 'clients.json'), '{}')
    fileGrantJournal(folder()).append([granted('a')])
    expect(bytes()).toBe(`${JSON.stringify({ v: 1, seq: 1, ...granted('a') })}\n`)
    expect(holders()).toEqual(['client:a'])
  })

  it('dreht an der Grenze: Die neue Datei beginnt, die alte bleibt Byte für Byte, die Nummer läuft weiter', () => {
    const line = JSON.stringify({ v: 1, seq: 1, ...granted('a') }).length + 1
    const journal = fileGrantJournal(folder(), line * 2 + 1)
    journal.append([granted('a')])
    journal.append([granted('b')])
    const old = bytes()
    for (const id of ['c', 'd', 'e']) expect(journal.append([granted(id)])).toEqual({ ok: true })
    expect(bytes()).toBe(old)
    expect(readdirSync(folder()).toSorted()).toEqual(['grants-0001.jsonl', 'grants-0002.jsonl', 'grants-0003.jsonl'])
    expect(journal.read()).toMatchObject({ entries: [1, 2, 3, 4, 5].map((seq) => ({ seq })), unreadable: 0 })
    expect(holders()).toEqual(['client:a', 'client:b', 'client:c', 'client:d', 'client:e'])
  })

  it('ein abgerissenes Ende bleibt stehen, und danach geht es in einer neuen Zeile weiter', () => {
    const journal = fileGrantJournal(folder())
    journal.append([granted('a')])
    const torn = '{"v":1,"seq":2,"kind":"gran'
    appendFileSync(path(), torn)
    const before = bytes()
    journal.append([granted('b')])
    expect(bytes().startsWith(`${before}\n`)).toBe(true)
    expect(journal.read()).toMatchObject({ entries: [{ seq: 1 }, { seq: 2 }], unreadable: 1 })
  })

  it('eine kaputte Zeile, eine falsche Form und eine unbekannte Art zählen als unlesbar, der Rest gilt', () => {
    const journal = fileGrantJournal(folder())
    journal.append([granted('a')])
    const { holder: _holder, ...nobody } = granted('x') as Record<string, unknown>
    for (const line of [
      'kein JSON',
      JSON.stringify({ v: 1, seq: 7, ...nobody }),
      JSON.stringify({ v: 1, seq: 8, at: 1, kind: 'device-paired' })
    ])
      appendFileSync(path(), `${line}\n`)
    journal.append([granted('b')])
    expect(journal.read()).toMatchObject({ entries: [{ seq: 1 }, { seq: 9 }], unreadable: 3 })
  })

  it('in eine Datei neuerer Fassung schreibt es nie, sondern beginnt die nächste', () => {
    mkdirSync(folder())
    const foreign = `${JSON.stringify({ v: 1, seq: 1, ...granted('a') })}\n{"v":2,"seq":5,"kind":"neu"}\n`
    writeFileSync(path(), foreign)
    const journal = fileGrantJournal(folder())
    expect(journal.append([granted('b')])).toEqual({ ok: true })
    expect(bytes()).toBe(foreign)
    expect(bytes(2)).toContain('"seq":6')
    expect(journal.read()).toMatchObject({ entries: [{ seq: 1 }, { seq: 6 }], unreadable: 0, newerAfter: 1 })
  })

  it('eine volle Datei gibt es ab 1 MiB: Die nächste Zeile beginnt eine neue', () => {
    mkdirSync(folder())
    const line = JSON.stringify({ v: 1, seq: 1, ...granted('a') }).length + 1
    writeFileSync(path(), `${' '.repeat(1024 * 1024 - 2 * line - 1)}\n`)
    const journal = fileGrantJournal(folder())
    journal.append([granted('a')])
    expect(readdirSync(folder())).toEqual(['grants-0001.jsonl'])
    journal.append([granted('b')])
    expect(readdirSync(folder()).toSorted()).toEqual(['grants-0001.jsonl', 'grants-0002.jsonl'])
    expect(statSync(path()).size).toBeLessThanOrEqual(1024 * 1024)
  })

  it('die Nummer läuft auch weiter, wenn die jüngste Datei keine nennt', () => {
    fileGrantJournal(folder()).append([granted('a'), granted('b')])
    writeFileSync(path(2), 'kaputt\n')
    const journal = fileGrantJournal(folder())
    journal.append([granted('c')])
    expect(bytes(2)).toContain('"seq":3')
  })

  it('eine Nummer am Ende des Zahlenraums zählt als unlesbar; danach steht, was mit ok beantwortet ist', () => {
    const journal = fileGrantJournal(folder())
    journal.append([granted('a')])
    appendFileSync(path(), `${JSON.stringify({ v: 1, seq: Number.MAX_SAFE_INTEGER, at: 1, kind: 'began' })}\n`)
    expect(journal.append([granted('b')])).toEqual({ ok: true })
    expect(journal.read()).toMatchObject({ entries: [{ seq: 1 }, { seq: 2 }], unreadable: 1 })
  })

  it('eine Zeit, die sich nicht zeigen lässt, zählt als unlesbar; der Rest gilt', () => {
    const journal = fileGrantJournal(folder())
    journal.append([granted('a', 8.64e15)])
    appendFileSync(path(), `${JSON.stringify({ v: 1, seq: 2, ...granted('b', 9e15) })}\n`)
    expect(journal.read()).toMatchObject({ entries: [{ seq: 1 }], unreadable: 1 })
  })

  it('einen Eintrag, den es nicht wieder läse, schreibt es nicht', () => {
    const journal = fileGrantJournal(folder())
    journal.append([granted('a')])
    const before = bytes()
    const noHolder = { ...granted('b'), holder: 'fremd' } as Parameters<typeof journal.append>[0][number]
    expect(journal.append([noHolder])).toEqual({ reason: 'write-failed' })
    expect(bytes()).toBe(before)
  })

  it('zwei Schreiber im Wechsel, auch beim Drehen: Keine Zeile geht verloren oder zerreißt', () => {
    const writers = [fileGrantJournal(folder(), 600), fileGrantJournal(folder(), 600)]
    for (let at = 0; at < 20; at++) writers[at % 2]!.append([granted(`n${at}`)])
    const read = writers[0]!.read()
    expect(read).toMatchObject({ unreadable: 0 })
    expect(holders()).toEqual(Array.from({ length: 20 }, (_, at) => `client:n${at}`))
    expect('entries' in read && read.entries.map(({ seq }) => seq)).toEqual(
      Array.from({ length: 20 }, (_, at) => at + 1)
    )
  })

  it('geht das Schreiben nicht, sagt es das und wirft nicht; ein Journal, das sich nicht lesen lässt, ist unreadable', () => {
    writeFileSync(join(root, 'datei'), '')
    const nowhere = fileGrantJournal(join(root, 'datei', 'agent-api'))
    expect(nowhere.append([granted('a')])).toEqual({ reason: 'write-failed' })
    mkdirSync(path(), { recursive: true })
    const journal = fileGrantJournal(folder())
    expect(journal.read()).toEqual({ reason: 'unreadable' })
    expect(journal.append([granted('a')])).toEqual({ reason: 'write-failed' })
  })

  it.skipIf(process.platform === 'win32')('Dateien 0600, Ordner 0700', () => {
    fileGrantJournal(folder()).append([granted('a')])
    expect(statSync(path()).mode & 0o777).toBe(0o600)
    expect(statSync(folder()).mode & 0o777).toBe(0o700)
  })
})
