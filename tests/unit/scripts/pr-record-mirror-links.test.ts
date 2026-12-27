/** E306: Ein neuer Markdown-Verweis ist kein Nachweis für die Herkunft einer alten Zeile. */
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, it } from 'vitest'
import { appendUnder, bodyText, MIRROR, readBody, withoutMirror } from '@src/shared/record-body'
import { syncedBody } from '@scripts/lib/pr-record.mjs'
import { bodyOf, countOf, ownSections } from '../shared/record-headings.testutil'

const source = { number: 7, url: 'https://github.com/o/r/pull/7' }
const label = 'Kommentare auf GitHub'
const heading = '## [' + label + ']'
const text = 'Text\n\n## Übergaben\n\nNur intern\n\n'
const defined = 'Text\n\n[' + label + ']: ' + source.url
const url = source.url + '#issuecomment-120'
const own = '- 2026-12-22 · kim · Eigener Auszug ([Link](' + url + '))'
const excerpt = heading + '\n\n' + own

function sync(input: string, body: string, messages?: string[]) {
  const comments = messages?.map((message) => ({
    body: message,
    url,
    author: { login: 'kim' },
    createdAt: '2026-12-22'
  }))
  return bodyText(syncedBody(readBody(input, undefined, 'hier'), { ...source, body, comments }, (local) => local))
}

it('schützt die Zeile auch bei einem ersten Abgleich ohne Kommentarliste', () => {
  const current = sync(text + excerpt, defined)
  const next = sync(current, defined, [])
  expect(next).toContain(excerpt)
  expect(next).toBe(current)
})

it('unterscheidet in lokalen Abschnitten lose Klammern vom Namen eines Abschnitts', () => {
  const local = excerpt + '\n\n## [Mitarbeit]\n\nNotiz'
  const body = readBody(text + local)
  expect(withoutMirror(local, body)).toBe(local)
  expect(appendUnder(local, '## Mitarbeit', '- kim', body)).toBe(local + '\n\n## Mitarbeit\n- kim')
})

it('lässt den Auszug bei einem weiteren echten Spiegel in Ruhe', () => {
  const local = text + excerpt + '\n\n' + MIRROR + '\n\nNotiz'
  const updated = sync(local, 'Text', ['Neu'])
  expect(updated).toContain(local + '\n- 2026-12-22 · kim · Neu')
  expect(sync(updated, 'Text', [])).toBe(local)
})

it('löscht ein gleichlautendes Zitat nicht anhand der Marke eines anderen Spiegels', () => {
  const first = sync(text + MIRROR + '\n\nNotiz', 'Text', ['Eigener Auszug'])
  const edited = first
    .replace(own, own.replace('Eigener Auszug', 'Bearbeitet'))
    .replace(MIRROR, excerpt + '\n\n' + MIRROR)
  expect(sync(edited, 'Text', [])).toBe(edited)
})

it('bewahrt alte Linkzeilen unter unaufgelösten langen Verweisen', () => {
  for (const suffix of ['[]', '[gh]']) {
    const section = heading + suffix + '\n\n' + own
    expect(sync(text + section, 'Text', [])).toBe(text + section)
    const next = sync(text + section, defined + '\n\n[gh]: ' + source.url, [])
    expect(sync(next, defined + '\n\n[gh]: ' + source.url, [])).toContain(section)
  }
})

it('bewahrt ein identisches Zitat noch nach dem Auflösen des Verweises', () => {
  const first = sync(text + MIRROR + '\n\nNotiz', 'Text', ['Eigener Auszug'])
  const edited = first
    .replace(own, own.replace('Eigener Auszug', 'Bearbeitet'))
    .replace(MIRROR, excerpt + '\n\n' + MIRROR)
  const updated = sync(edited, defined, [])
  expect(updated).toContain(excerpt)
  expect(sync(updated, defined, [])).toBe(updated)
})

it('erkennt die belegte geteilte Liste auch nach Wegfall der Definition', () => {
  const local = heading + '\n\nEigene Zeile'
  const first = sync(defined + '\n\n' + local, 'Text', ['Erster', 'Zweiter'])
  const second = '- 2026-12-22 · kim · Zweiter'
  for (const title of ['## Notizen', MIRROR, heading]) {
    const next = title + '\n\nPrivat'
    const edited = first.replace(second, next + '\n\n' + second)
    const updated = sync(edited, 'Text', [])
    expect(updated).toContain(local)
    expect(updated).toContain(next)
    expect(updated).not.toContain('Erster')
    expect(updated).not.toContain('Zweiter')
    expect(sync(updated, 'Text', [])).toBe(updated)
  }
})

it('bewahrt das Zitat, wenn der erste Abgleich die Adresse mit Schrägstrich nennt', () => {
  const initial = readBody(text + excerpt, undefined, 'hier')
  const alias = { ...source, url: source.url + '/', body: defined, comments: [] }
  const first = bodyText(syncedBody(initial, alias, (local) => local))
  expect(first).toContain(own)
  const canonical = sync(first, defined, [])
  expect(canonical).toContain(own)
  expect(sync(canonical, defined, [])).toBe(canonical)
})

const alias = source.url.replace('o/r', 'O/R') + '/'
const oldLine = own.replace('Eigener Auszug', 'Alt')
// Vom bisherigen Skript für die Akte „hier“ und die Schreibweise O/R/pull/7/ gesetzte Marke.
const oldMirror = oldLine + '\n  <!-- minimap: GitHub 8595a6bd77315ca79c7a8650 -->  '
const localNotes = 'Privat  \nFortsetzung\n' + own

function atAddress(address: string, input: string, comments: string[] = []) {
  const values = comments.map((body) => ({ body, createdAt: '2026-12-22', author: { login: 'kim' }, url }))
  const pr = { ...source, url: address, comments: values, body: 'Text' }
  return bodyText(syncedBody(readBody(input, undefined, 'hier'), pr, (rest) => rest))
}

it('erneuert echte Kommentare bei wechselnder Schreibweise der GitHub-Adresse', () => {
  const original = text + MIRROR + '\n\n' + localNotes
  const created = atAddress(alias, original, ['Alt'])
  expect(atAddress(source.url, created, ['Alt'])).toBe(created)
  const changed = atAddress(source.url, created, ['Neu'])
  expect(changed).not.toContain(' · Alt ')
  expect(countOf(changed, ' · Neu ')).toBe(1)
  expect(atAddress(source.url + '/', changed, ['Neu'])).toBe(changed)
  const cleared = atAddress(alias, changed)
  expect(cleared).toContain(localNotes)
  expect(cleared).not.toContain(' · Neu ')
  expect(atAddress(source.url, cleared)).toBe(cleared)
})

it('bindet kopierte Marken weiterhin an Akte, Nummer und Projekt', () => {
  const original = text + MIRROR + '\n\n' + localNotes + '\n' + oldMirror
  const previous = { ...source, url: alias }
  for (const [id, prior, next] of [
    ['anders', previous, source],
    ['hier', { ...previous, number: 8 }, source],
    ['hier', source, source],
    ['hier', previous, { number: 8, url: source.url.replace('/7', '/8') }],
    ['hier', previous, { ...source, url: source.url.replace('o/r', 'x/r') }],
    ['hier', previous, { ...source, url: source.url.replace('github.com', 'github.com.example') }]
  ] as const) {
    const input = readBody(original, undefined, id)
    expect(bodyText(syncedBody(input, { ...next, body: 'Text', comments: [] }, (rest) => rest, prior))).toBe(original)
  }
})

it('fasst ähnliche Adressen außerhalb gültiger GitHub-Verweise nicht zusammen', () => {
  for (const address of [
    source.url.replace('github.com', 'example.org'),
    source.url.replace('/7', '/8'),
    source.url.replace('https:', 'http:'),
    source.url + '?x',
    source.url.replace('/r/', '/../')
  ]) {
    const original = atAddress(address, text + MIRROR + '\n\nPrivat', ['Alt'])
    expect(atAddress(address.toUpperCase() + '/', original)).toBe(original)
  }
})

it('übernimmt die alte Marke beim Adresswechsel ohne Kommentarliste aus dem Aktenkopf', () => {
  const dir = mkdtempSync(join(tmpdir(), 'minimap-adresse-'))
  try {
    const folder = join(dir, '.minimap', 'pull-requests')
    mkdirSync(folder, { recursive: true })
    const file = join(folder, 'hier.md')
    const head = '---\nschema_version: 3\nid: hier\ntitle: Titel\nstage: design\nbranch: x\nbase: main\n'
    const github = 'github: {number: 7, url: "' + alias + '", state: open, labels: [], assignees: []}\n---\n\n'
    const example = '~~~md\n' + oldMirror + '\n~~~'
    const local = [MIRROR, localNotes, example, oldMirror, ownSections].join('\n\n')
    writeFileSync(file, head + github + '# Eigen\n\nText\n\n' + local + '\n')
    const run = (comments?: string[]) => {
      const pr = {
        ...source,
        title: 'Titel',
        headRefName: 'x',
        baseRefName: 'main',
        state: 'OPEN',
        body: 'Text',
        comments: comments?.map((body) => ({ body, url, author: { login: 'kim' }, createdAt: '2026-12-22' }))
      }
      execFileSync(process.execPath, ['.claude/skills/claim-pr/pr-record.mjs', '--dir', dir, '--sync'], {
        input: JSON.stringify(pr)
      })
      const current = bodyOf(readFileSync(file, 'utf8'))
      for (const part of ['# Eigen', localNotes, example, ownSections]) expect(countOf(current, part)).toBe(1)
      return current
    }
    const kept = run()
    expect(countOf(kept, oldLine)).toBe(2)
    expect(run()).toBe(kept)
    const changed = run(['Neu'])
    expect(countOf(changed, oldLine)).toBe(1)
    expect(countOf(changed, ' · Neu ')).toBe(1)
    expect(run(['Neu'])).toBe(changed)
    const cleared = run([])
    expect(cleared).not.toContain(' · Neu ')
    expect(run([])).toBe(cleared)
  } finally {
    rmSync(dir, { recursive: true, force: true, maxRetries: 5 })
  }
}, 60_000)

const beforeChange = { ...source, url: source.url.replace('o/r', 'O/R') }
const unmarked = oldLine.replace(source.url, beforeChange.url)
const oldSection = [text + MIRROR, 'Eigene Notiz', unmarked, 'Danach'].join('\n\n')
function switchAddress(input: string, linked: typeof source | null, messages?: string[]) {
  const comments = messages?.map((body) => ({
    body,
    createdAt: '2026-12-22',
    author: { login: 'kim' },
    url: beforeChange.url + '#issuecomment-120'
  }))
  const next = { ...source, body: 'Text', comments }
  return bodyText(syncedBody(readBody(input, undefined, 'hier'), next, (rest) => rest, linked))
}

it.each(['sofort', 'nach einer Antwort ohne Kommentare'])(
  'erneuert einen alten Link aus dem bisherigen Aktenkopf %s',
  (mode) => {
    const direct = mode === 'sofort'
    const prior = direct ? oldSection : switchAddress(oldSection, beforeChange)
    expect(prior).toContain(unmarked)
    const once = switchAddress(prior, direct ? beforeChange : source, ['Alt'])
    expect(countOf(once, unmarked)).toBe(1)
    expect(switchAddress(once, source, ['Alt'])).toBe(once)
    const empty = switchAddress(once, source, [])
    expect(empty).not.toContain(unmarked)
    for (const note of ['Eigene Notiz', 'Danach']) expect(countOf(empty, note)).toBe(1)
  }
)

it('schützt beim Adresswechsel eine eigene Zeile, die erst zum neuen Aktenkopf passt', () => {
  for (const comments of [undefined, [], ['Neu']]) {
    const first = switchAddress(oldSection + '\n' + own, beforeChange, comments)
    expect(first).toContain(own)
    const empty = switchAddress(first, source, [])
    expect(empty).toContain(own)
    expect(empty).not.toContain(unmarked)
  }
})

it('erkennt den alten Link nur bei einem Adresswechsel desselben Pull Requests', () => {
  for (const other of [
    { ...beforeChange, number: 8 },
    { ...source, url: source.url.replace('o/r', 'x/r') }
  ]) {
    expect(switchAddress(oldSection, other, [])).toContain(unmarked)
  }
})

it.each([
  ['ohne Verknüpfung', null],
  ['mit anderem Projekt', { ...source, url: source.url.replace('o/r', 'o/fork') }],
  ['mit anderer Nummer', { number: 8, url: source.url.replace('/7', '/8') }]
] as const)('schützt ein Zitat zum neuen Pull Request bei bisheriger Akte %s', (_mode, prior) => {
  const local = [text + MIRROR, own, 'Notiz'].join('\n\n')
  for (const comments of [[], undefined, ['Neu']]) {
    const first = switchAddress(local, prior, comments)
    expect(first).toContain(own)
    const empty = switchAddress(first, source, [])
    expect(countOf(empty, own)).toBe(1)
    expect(countOf(empty, 'Notiz')).toBe(1)
    expect(empty).not.toContain(' · Neu ')
    expect(switchAddress(empty, source, [])).toBe(empty)
  }
})
