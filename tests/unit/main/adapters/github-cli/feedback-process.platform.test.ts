/** Echte Kindprozesse ohne Installation von gh, ohne Anmeldung und ohne Netz. */
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { setTimeout as pause } from 'node:timers/promises'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { createFeedbackGitHub } from '@src/main/adapters/github-cli/feedback'
import { candidate, foreignCandidate, selection } from './feedback-issues.testutil'

const standIn = join(import.meta.dirname, '../../../../fakes/feedback-gh.mjs')
const author = { id: 8, login: 'Ada' }
const post = { title: '@name „Überblick“', body: 'Vorschlag\n"Änderung" von @name\n' + 'ö'.repeat(20000), author }
const url = 'https://github.com/MichaelKayos/Minimap/issues/42'
const saved = { number: 42, html_url: url }
const getUser = ['api', '--hostname', 'github.com', '-X', 'GET', 'user']
const checkedAt = Date.parse('2026-12-29T05:10:15Z')
const created_at = '2026-12-29T05:10:16Z'
const checkedUser = { args: [...getUser, '--include'], input: null, isolated: true }

const record = () => true
const current = { stdout: JSON.stringify({ ...author, extra: 'bleibt intern' }) }
const emptyPage = { stdout: '[]' }
const firstPage = { stdout: JSON.stringify([{ ...saved, user: { id: 9 }, title: 'Andere', body: null, created_at }]) }
const readPage = (n: number, size = 20) => ({
  args: [
    ...getUser.slice(0, -1),
    `repos/MichaelKayos/Minimap/issues?state=all&sort=created&direction=desc&per_page=${size}&page=${n}`,
    '--include'
  ],
  input: null,
  isolated: true
})
let folder: string
let trace: string
beforeEach(() => {
  const root = join(process.cwd(), 'artifacts/tmp')
  mkdirSync(root, { recursive: true })
  folder = mkdtempSync(join(root, 'feedback-'))
  trace = join(folder, 'calls.jsonl')
})
afterEach(() => {
  vi.unstubAllEnvs()
  vi.useRealTimers()
  rmSync(folder, { recursive: true, force: true })
})

function client(...answers: object[]) {
  return createFeedbackGitHub(() => {
    const next = answers.shift()
    if (!next) return
    // Auch große Testantworten passen so unter Windows durch die Prozessgrenze.
    const file = join(folder, 'answer.json')
    writeFileSync(file, JSON.stringify(next))
    return { file: process.execPath, before: [standIn, trace, file] }
  })
}
function calls() {
  if (!existsSync(trace)) return []
  return readFileSync(trace, 'utf8')
    .trim()
    .split('\n')
    .map((line): unknown => JSON.parse(line))
}

it('schickt exakt Titel und Beschreibung nur als JSON auf stdin an das feste Ziel', async () => {
  for (const name of ['GH_TOKEN', 'GITHUB_TOKEN', 'GH_REPO']) vi.stubEnv(name, 'nur-im-test')
  const gh = client(current, current, { stdout: JSON.stringify({ ...saved, extra: 'intern' }) })
  expect(await gh.account()).toEqual({ value: author })
  expect(await gh.create(post, record)).toEqual({ value: { number: saved.number, url } })
  const read = { args: getUser, input: null, isolated: true }
  expect(calls()).toEqual([
    read,
    checkedUser,
    {
      args: ['api', '--hostname', 'github.com', '-X', 'POST', 'repos/MichaelKayos/Minimap/issues', '--input', '-'],
      input: JSON.stringify({ title: post.title, body: post.body }),
      isolated: true
    }
  ])
})

it('findet nach verloren gegangener Antwort auch im App-Testprofil genau ein Issue', async () => {
  const stub = join(import.meta.dirname, '../../../../fakes/feedback-e2e.mjs')
  const open = () => createFeedbackGitHub(() => ({ file: process.execPath, before: [stub, folder] }))
  writeFileSync(join(folder, 'mode'), 'lost')
  expect(await open().create(post, record)).toEqual({ reason: 'unclear' })
  expect(await open().find(post, checkedAt)).toEqual({ checkedAt, ...selection(candidate(42, true, created_at)) })
  const sent = readFileSync(join(folder, 'issues.jsonl'), 'utf8').trimEnd().split('\n')
  expect(sent).toHaveLength(1)
  expect(JSON.parse(sent[0]!)).toEqual({ ...saved, created_at, user: author, title: post.title, body: post.body })
})

it('liest für die Suche das Konto neu und verwendet ausschließlich GET', async () => {
  const page = Array.from({ length: 20 }, (_, i) => ({
    number: i + 1,
    html_url: 'https://github.com/MichaelKayos/Minimap/issues/' + (i + 1),
    user: { id: 9 },
    created_at,
    title: 'Anderes Issue',
    body: null
  }))
  const pages = [{ stdout: JSON.stringify(page) }, emptyPage]
  const gh = client(current, ...pages)
  expect(await gh.find(post, checkedAt)).toEqual({ checkedAt, ...selection() })
  expect(calls()).toEqual([checkedUser, readPage(1), readPage(2)])
})

it('zeigt nach Verbindungsabbruch und zurückgewechseltem Konto den fremden Treffer mit Login', async () => {
  const published = { ...saved, created_at, user: { login: 'Lin', id: 19 }, title: post.title, body: post.body }
  const pages = [{ stdout: JSON.stringify([published]) }, emptyPage]
  const gh = client(current, { code: 1, stderr: 'connection reset' }, current, ...pages)
  const reply = await gh.create(post, record)
  // Kontoprüfung oder POST? Nur die Argumente zeigen, nie den Text auf stdin.
  expect(reply, 'gh-Aufrufe ' + JSON.stringify(calls(), ['args'])).toEqual({ reason: 'unclear' })
  expect(await gh.find(post, checkedAt)).toEqual({
    ...selection(foreignCandidate(42, 'Lin', created_at)),
    checkedAt
  })
  expect(calls()).toEqual([
    checkedUser,
    {
      args: ['api', '--hostname', 'github.com', '-X', 'POST', 'repos/MichaelKayos/Minimap/issues', '--input', '-'],
      input: JSON.stringify({ title: post.title, body: post.body }),
      isolated: true
    },
    checkedUser,
    ...[1, 2].map((n) => readPage(n))
  ])
})

it('stoppt Schreiben und Suche bei geänderter Konto-ID', async () => {
  const changed = { stdout: JSON.stringify({ ...author, id: 9 }) }
  const gh = client(current, changed, changed)
  expect(await gh.account()).toEqual({ value: author })
  const save = vi.fn(record)
  expect(await gh.create(post, save)).toEqual({ reason: 'account-changed' })
  expect(save).not.toHaveBeenCalled()
  expect(await gh.find(post, checkedAt)).toEqual({ reason: 'account-changed' })
  expect(calls()).toEqual([{ args: getUser, input: null, isolated: true }, checkedUser, checkedUser])
})

it('erlaubt nach einer Umbenennung nur die Suche bei unveränderter Konto-ID', async () => {
  const renamed = { ...author, login: 'Neu' }
  const changed = { stdout: JSON.stringify(renamed) }
  const published = { ...saved, created_at, user: renamed, title: post.title, body: post.body }
  const page = { stdout: JSON.stringify([published]) }
  const gh = client(current, changed, changed, page, emptyPage)
  expect(await gh.account()).toEqual({ value: author })
  const save = vi.fn(record)
  expect(await gh.create(post, save)).toEqual({ reason: 'account-changed' })
  expect(save).not.toHaveBeenCalled()
  expect(await gh.find(post, checkedAt)).toEqual({ checkedAt, ...selection(candidate(saved.number, true, created_at)) })
  expect(calls()).toEqual([
    { args: getUser, input: null, isolated: true },
    checkedUser,
    checkedUser,
    ...[1, 2].map((n) => readPage(n))
  ])
})

function invalidUtf8(value: unknown) {
  const bytes = Buffer.from(JSON.stringify(value))
  bytes[bytes.indexOf('!')] = 0xff
  return { stdoutBase64: bytes.toString('base64') }
}

it('wertet ein ungültiges UTF-8-Byte im Issue-Text als fehlgeschlagene Suche', async () => {
  const expected = { ...post, body: 'Eine Rückmeldung!' }
  const published = { ...saved, created_at, user: author, title: expected.title, body: expected.body }
  const gh = client(current, invalidUtf8([published]))
  expect(await gh.find(expected, checkedAt)).toEqual({ reason: 'unavailable' })
  expect(calls()).toHaveLength(2)
})

it('lässt den Versand bei ungültigem UTF-8 trotz Issue-Link offen', async () => {
  const gh = client(current, invalidUtf8({ ...saved, body: '!' }))
  expect(await gh.create(post, record)).toEqual({ reason: 'unclear' })
  expect(calls()).toHaveLength(2)
})

it('erkennt einen gültig kodierten U+FFFD im Issue-Text', async () => {
  const replacementPost = { ...post, body: post.body + '�' }
  const published = { ...saved, created_at, user: author, title: post.title, body: replacementPost.body }
  const page = { stdout: JSON.stringify([published]) }
  const gh = client(current, page, emptyPage)
  expect(await gh.find(replacementPost, checkedAt)).toEqual({
    checkedAt,
    ...selection(candidate(saved.number, true, created_at))
  })
  expect(calls()).toEqual([checkedUser, ...[1, 2].map((n) => readPage(n))])
})

it('ohne Testprogramm oder nach Abbruch startet nichts', async () => {
  expect(await client().account()).toEqual({ reason: 'gh-missing' })
  expect(await client(current).create(post, record, AbortSignal.abort())).toEqual({ reason: 'unavailable' })
  expect(calls()).toEqual([])
})

it('behandelt ein fehlendes Programm auch beim Start als nicht installiert', async () => {
  const gh = createFeedbackGitHub(() => ({ file: join(folder, 'fehlt.exe'), before: [] }))
  expect(await gh.account()).toEqual({ reason: 'gh-missing' })
})

it.each<[object, string]>([
  [{ code: 4, stderr: 'interne Meldung' }, 'signed-out'],
  [{ code: 1, stderr: 'gh auth login' }, 'signed-out'],
  [{ code: 1, stderr: 'error connecting to api.github.com' }, 'offline'],
  [{ code: 1, stderr: 'gh: API rate limit exceeded (HTTP 403)' }, 'rate-limit'],
  [{ code: 1, stderr: 'gh: Too many requests (HTTP 429)' }, 'rate-limit'],
  [{ stdout: '{"login":"Name"}' }, 'unavailable'],
  [{ stdout: '{"id":0,"login":"Name"}' }, 'unavailable'],
  [{ stdout: '{"id":1,"login":"mit Leerzeichen"}' }, 'unavailable'],
  [{ stdout: 'kaputt' }, 'unavailable']
])('nennt vor dem Senden nur den Grund (Fall %#)', async (answer, reason) => {
  const save = vi.fn(record)
  expect(await client(answer).create(post, save)).toEqual({ reason })
  expect(save).not.toHaveBeenCalled()
  expect(calls()).toHaveLength(1)
})

it.each<[object, string]>([
  [{ code: 1, stderr: 'gh: Bad credentials (HTTP 401)' }, 'signed-out'],
  [{ code: 1, stderr: 'gh: Forbidden (HTTP 403)' }, 'forbidden'],
  [{ code: 1, stderr: 'gh: API rate limit exceeded (HTTP 403)' }, 'rate-limit'],
  [{ code: 1, stderr: 'gh: Too many requests (HTTP 429)' }, 'rate-limit'],
  [{ code: 1, stderr: 'gh: Validation Failed (HTTP 422)' }, 'unavailable'],
  [{ code: 1, stderr: 'gh: rate limit (HTTP 503)' }, 'unclear'],
  [{ code: 1, stderr: 'connection reset' }, 'unclear'],
  [{ code: 1, stderr: 'timeout' }, 'unclear'],
  [{ stdout: 'kaputt' }, 'unclear'],
  [{ stdout: JSON.stringify({ ...saved, number: 43 }) }, 'unclear'],
  [{ stdout: JSON.stringify({ ...saved, html_url: url + '?weiter' }) }, 'unclear'],
  [{ stdout: JSON.stringify({ ...saved, pull_request: {} }) }, 'unclear'],
  [{}, 'unclear']
])('unterscheidet Ablehnung und fehlende Bestätigung beim Senden (Fall %#)', async (answer, reason) => {
  expect(await client(current, answer).create(post, record)).toEqual({ reason })
  expect(calls()).toHaveLength(2)
})

it('lässt den Versand bei Issue-Beleg und gleichzeitiger Ablehnung offen', async () => {
  const gh = client(current, { code: 1, stdout: JSON.stringify(saved), stderr: 'gh: Forbidden (HTTP 403)' })
  expect(await gh.create(post, record)).toEqual({ reason: 'unclear' })
  expect(calls()).toHaveLength(2)
})

const apiError = (message: string, status: string) => ({
  message,
  documentation_url: 'https://docs.github.com/rest/issues/issues#create-an-issue',
  status
})

const limit = 'API rate limit exceeded for user ID 8.'
const limited = {
  message: limit,
  documentation_url: 'https://docs.github.com/rest/overview/resources-in-the-rest-api#rate-limiting'
}

it.each<[string, object, string]>([
  [`gh: ${limit} (HTTP 403)`, limited, 'rate-limit'],
  ['gh: Too many requests (HTTP 429)', { message: 'Too many requests' }, 'rate-limit'],
  [`gh: ${limit} (HTTP 403)`, { ...limited, status: '503' }, 'unclear'],
  [`gh: ${limit} (HTTP 403)`, { ...limited, ...saved }, 'unclear'],
  [`gh: ${limit} (HTTP 403)`, { message: 'Forbidden' }, 'unclear'],
  ['gh: Forbidden (HTTP 403)', limited, 'unclear'],
  [`gh: ${limit} (HTTP 503)`, limited, 'unclear']
])('erkennt ohne Status im JSON nur eine übereinstimmende Anfragegrenze (Fall %#)', async (stderr, error, reason) => {
  const gh = client(current, { code: 1, stderr, stdout: JSON.stringify(error) })
  expect(await gh.create(post, record)).toEqual({ reason })
  expect(calls()).toHaveLength(2)
})

it.each<[object, string]>([
  [{ stdout: JSON.stringify(apiError('Forbidden', '403')) }, 'forbidden'],
  [{ stdout: JSON.stringify(apiError('Forbidden', '404')) }, 'unclear'],
  [{ stdout: JSON.stringify({ ...apiError('Forbidden', '403'), ...saved }) }, 'unclear'],
  [{ stdout: '{"message":' }, 'unclear'],
  [invalidUtf8(apiError('Forbidden!', '403')), 'unclear']
])('prüft den API-Fehler unter Exit 1 gegen stdout (Fall %#)', async (answer, reason) => {
  const gh = client(current, { code: 1, stderr: 'gh: Forbidden (HTTP 403)', ...answer })
  expect(await gh.create(post, record)).toEqual({ reason })
  expect(calls()).toHaveLength(2)
})

it('nennt die bestätigte Anfragegrenze auch ohne Dokumentationslink', async () => {
  const gh = client(current, {
    code: 1,
    stderr: 'gh: Too many requests (HTTP 429)',
    stdout: JSON.stringify({ message: 'Too many requests', status: '429' })
  })
  expect(await gh.create(post, record)).toEqual({ reason: 'rate-limit' })
  expect(calls()).toHaveLength(2)
})

it('nennt auch einen bestätigten Validierungsfehler mit Details als Ablehnung', async () => {
  const gh = client(current, {
    code: 1,
    stderr: 'gh: Validation Failed (HTTP 422)',
    stdout: JSON.stringify({ ...apiError('Validation Failed', '422'), errors: [{ code: 'missing_field' }] })
  })
  expect(await gh.create(post, record)).toEqual({ reason: 'unavailable' })
  expect(calls()).toHaveLength(2)
})

it('der Abbruch nach Eingang des Textes im Kind lässt das Ergebnis offen', async ({ signal }) => {
  const controller = new AbortController()
  const pending = client(current, { hang: true }).create(post, record, controller.signal)
  try {
    while (!existsSync(trace + '.ready')) await pause(20, undefined, { signal })
    expect(calls()).toHaveLength(2)
  } finally {
    controller.abort()
  }
  expect(await pending).toEqual({ reason: 'unclear' })
})

it('meldet nach einem Kontowechsel beim POST den bestätigten Autor ohne Zusatzdaten', async () => {
  const postedBy = { ...author, id: 19 }
  const gh = client(current, {
    stdout: JSON.stringify({ ...saved, user: { ...postedBy, extra: 'intern' } })
  })
  expect(await gh.create(post, record)).toEqual({ value: { number: saved.number, url }, postedBy })
  expect(calls()).toHaveLength(2)
})

it('meldet auch einen geänderten Login bei gleicher Autor-ID', async () => {
  const postedBy = { ...author, login: 'Lin' }
  const gh = client(current, { stdout: JSON.stringify({ ...saved, user: postedBy }) })
  expect(await gh.create(post, record)).toEqual({ value: { number: saved.number, url }, postedBy })
  expect(calls()).toHaveLength(2)
})

it.each([author, { ...author, login: 'ungültiger Name' }, { ...author, id: -1 }])(
  'belässt es bei unverändertem oder ungültigem Autor beim bestätigten Link (Fall %#)',
  async (user) => {
    const gh = client(current, { stdout: JSON.stringify({ ...saved, user }) })
    expect(await gh.create(post, record)).toEqual({ value: { number: saved.number, url } })
    expect(calls()).toHaveLength(2)
  }
)

it('hält die GitHub-Zeit vor dem POST fest', async () => {
  vi.useFakeTimers({ toFake: ['Date'], now: Date.UTC(2045, 6, 8) })
  const record = vi.fn((_at: number) => {
    expect(calls()).toEqual([checkedUser])
    return true
  })
  const gh = client({ ...current, headers: ['dAtE: Tue, 29 Dec 2026 05:10:15 GMT'] }, { stdout: JSON.stringify(saved) })
  expect(await gh.create(post, record)).toEqual({ value: { number: 42, url } })
  expect(record.mock.calls).toEqual([[checkedAt]])
  expect(calls()).toHaveLength(2)
})

it('findet hinter neun riesigen fremden Issues den Treffer mit kleineren Seiten', async () => {
  const rows = Array.from({ length: 9 }, (_, i) => ({
    number: 51 - i,
    html_url: 'https://github.com/MichaelKayos/Minimap/issues/' + (51 - i),
    user: { id: 9 },
    title: 'Fremde', // Legt die Grenze von 2 MiB mitten in ein UTF-8-Zeichen.
    body: '🌍',
    created_at
  }))
  const match = { ...saved, user: author, title: post.title, body: post.body, created_at }
  const page = (issues: object[]) => ({ stdout: JSON.stringify(issues), expand: { symbol: '🌍', count: 65_000 } })
  const large = page([...rows, match])
  const small = [page(rows.slice(0, 5)), page([...rows.slice(5), match]), emptyPage]
  const gh = client(current, large, large, ...small)
  expect(await gh.find(post, checkedAt)).toEqual({ checkedAt, ...selection(candidate(42, true, created_at)) })
  expect(calls()).toEqual([checkedUser, readPage(1), readPage(1, 10), ...[1, 2, 3].map((n) => readPage(n, 5))])
})

it.each(
  [[], ['Date: gestern'], ['Date: Tue, 29 Dec 2026 05:10:15 GMT', 'DATE: Tue, 29 Dec 2026 05:10:15 GMT']].map(
    (headers) => ({ headers })
  )
)('nur der Versand benötigt eine eindeutige GitHub-Zeit der Kontoprüfung (Fall %#)', async ({ headers }) => {
  const user = { ...current, headers }
  const save = vi.fn(record)
  expect(await client(user, { stdout: JSON.stringify(saved) }).create(post, save)).toEqual({
    reason: 'feedback-send-clock'
  })
  expect(save).not.toHaveBeenCalled()
  expect(await client(user, emptyPage).find(post, checkedAt)).toStrictEqual({ ...selection(), checkedAt })
  expect(calls()).toEqual([checkedUser, checkedUser, readPage(1)])
})

it('verwendet bei späterer Antwort die Seitenzeit statt der Zeit der Kontoprüfung', async () => {
  const later = { ...emptyPage, headers: ['Date: Tue, 29 Dec 2026 05:40:15 GMT'] }
  const gh = client(current, later)
  expect(await gh.find(post, checkedAt)).toStrictEqual({
    ...selection(),
    checkedAt: Date.parse('2026-12-29T05:40:15Z')
  })
})

it('nimmt bei fortschreitender Uhr die letzte Seite als Suchende', async () => {
  const first = { ...firstPage, headers: ['Date: Tue, 29 Dec 2026 05:10:16 GMT'] }
  const last = { ...emptyPage, headers: ['Date: Tue, 29 Dec 2026 05:10:17 GMT'] }
  expect(await client(current, first, last).find(post, checkedAt)).toStrictEqual({
    ...selection(),
    checkedAt: Date.parse('2026-12-29T05:10:17Z')
  })
})

it('meldet auch eine vor der Kontoprüfung und dem Versuch liegende Seitenzeit unverändert', async () => {
  const user = { ...current, headers: ['Date: Tue, 29 Dec 2026 05:20:16 GMT'] }
  const early = { ...emptyPage, headers: ['Date: Tue, 29 Dec 2026 05:10:14 GMT'] }
  expect(await client(user, early).find(post, checkedAt)).toStrictEqual({
    ...selection(),
    checkedAt: Date.parse('2026-12-29T05:10:14Z')
  })
})

it('nimmt auch bei einem Rücksprung zwischen den Seiten die letzte Seitenzeit', async () => {
  const later = { ...firstPage, headers: ['Date: Tue, 29 Dec 2026 05:10:16 GMT'] }
  expect(await client(current, later, emptyPage).find(post, checkedAt)).toStrictEqual({ ...selection(), checkedAt })
})

it('meldet den Treffer mit der letzten Seitenzeit auch bei fehlendem Datum einer Zwischenseite', async () => {
  const match = { ...saved, user: author, title: post.title, body: post.body, created_at }
  const page = { stdout: JSON.stringify([match]) }
  const gh = client(current, { ...page, headers: [] }, emptyPage)
  expect(await gh.find(post, checkedAt)).toStrictEqual({ ...selection(candidate(42, true, created_at)), checkedAt })
})

it('lässt bei leerer Auswahl und fehlendem Datum der letzten Seite die Prüfzeit weg', async () => {
  const gh = client(current, { ...emptyPage, headers: [] })
  expect(await gh.find(post, checkedAt)).toStrictEqual(selection())
})

it('behält die manuelle Wahl bei ungültigem Datum der letzten Seite', async () => {
  const edited = { ...saved, user: author, title: 'Geändert', body: post.body, created_at }
  const page = { stdout: JSON.stringify([edited]) }
  const gh = client(current, page, { ...emptyPage, headers: ['Date: gestern'] })
  expect(await gh.find(post, checkedAt)).toStrictEqual(selection(candidate(42, false, created_at)))
})

it('wendet beim Wechsel der Seitengröße nur die Zeit der letzten Seite an', async () => {
  const first = { ...saved, user: { id: 9 }, title: 'Anderes', body: null, created_at }
  const second = { ...first, number: 41, html_url: 'https://github.com/MichaelKayos/Minimap/issues/41' }
  const later = { stdout: JSON.stringify([first]), headers: ['Date: Tue, 29 Dec 2026 05:10:16 GMT'] }
  const large = { stdout: ' []', expand: { symbol: ' ', count: 2 * 1024 * 1024 } }
  const smaller = [{ stdout: JSON.stringify([first, second]) }, emptyPage]
  const gh = client(current, later, large, ...smaller)
  expect(await gh.find(post, checkedAt)).toStrictEqual({ ...selection(), checkedAt })
  expect(calls()).toEqual([checkedUser, readPage(1), readPage(2), ...[1, 2].map((n) => readPage(n, 10))])
})

it('beendet die Suche bei einer leeren Seite mit Verweis auf die nächste Seite ohne Freigabe', async () => {
  const next = { ...emptyPage, headers: ['Link: <https://api.github.com/next>; rel="next"'] }
  expect(await client(current, next, next).find(post, checkedAt)).toEqual({ reason: 'unavailable' })
  expect(calls()).toEqual([checkedUser, readPage(1)])
})

it.each(['Fehler', 'Ausnahme', 'Abbruch'])('startet bei %s beim Sichern des Versuchs keinen POST', async (problem) => {
  const controller = new AbortController()
  const save = vi.fn((_at: number) => {
    if (problem === 'Ausnahme') throw new Error('Schreiben fehlgeschlagen')
    if (problem === 'Abbruch') controller.abort()
    return problem === 'Abbruch'
  })
  const gh = client(current, { stdout: JSON.stringify(saved) })
  expect(await gh.create(post, save, controller.signal)).toEqual({ reason: 'unavailable' })
  expect(save.mock.calls).toEqual([[checkedAt]])
  expect(calls()).toEqual([checkedUser])
})

it('bricht die Suche auf der zweiten Seite im Kind ab', async ({ signal }) => {
  const controller = new AbortController()
  const pending = client(current, firstPage, { hang: true }).find(post, checkedAt, controller.signal)
  try {
    while (!existsSync(trace + '.ready')) await pause(20, undefined, { signal })
    expect(calls()).toEqual([checkedUser, readPage(1), readPage(2)])
  } finally {
    controller.abort()
  }
  expect(await pending).toEqual({ reason: 'unavailable' })
})

it('wertet eine zu große Konto- oder POST-Antwort niemals als Bestätigung oder Ablehnung', async () => {
  const large = { stdout: ' ' + JSON.stringify(author), expand: { symbol: ' ', count: 2 * 1024 * 1024 } }
  const save = vi.fn(record)
  expect(await client(large).create(post, save)).toEqual({ reason: 'unavailable' })
  expect(save).not.toHaveBeenCalled()
  expect(await client(current, large).create(post, save)).toEqual({ reason: 'unclear' })
  expect(save).toHaveBeenCalledOnce()
  expect(calls()).toHaveLength(3)
})
