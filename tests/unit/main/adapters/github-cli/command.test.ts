/** `systemGh` mit einem Ersatz für das Programm: Der Abbruch erreicht den Prozess und wird nie zur Ausnahme. */
import { PassThrough } from 'node:stream'
import { afterEach, expect, it, vi } from 'vitest'
import { createGitHubClient } from '@src/main/adapters/github-cli'
import { systemGh } from '@src/main/adapters/github-cli/command'
import { createFeedbackGitHub } from '@src/main/adapters/github-cli/feedback'

const execFile = vi.hoisted(() => vi.fn())
vi.mock('node:child_process', async (original) => {
  const { promisify } = await import('node:util')
  return {
    ...(await original<typeof import('node:child_process')>()),
    execFile: Object.assign(vi.fn(), { [promisify.custom]: execFile })
  }
})
vi.mock('node:fs', async (original) => ({
  ...(await original<typeof import('node:fs')>()),
  statSync: () => ({ isFile: () => true })
}))
afterEach(() => vi.unstubAllEnvs())

it.each(['Systemzugang', 'Testzugang'])('öffnet mit %s allein keinen Feedback-Zugang', async (kind) => {
  vi.stubEnv('ProgramFiles', 'C:\\Programme')
  const gh = vi.fn(async () => ({ id: 8, login: 'Ada' }))
  const { feedback } = createGitHubClient(kind === 'Testzugang' ? gh : undefined)
  const post = { author: { id: 8, login: 'Ada' }, title: 'Idee', body: 'Vorschlag' }
  const record = vi.fn(() => true)
  const refused = { reason: 'feedback-package-required' }
  const before = execFile.mock.calls.length
  expect(await feedback.account()).toEqual(refused)
  expect(await feedback.create(post, record)).toEqual(refused)
  expect(await feedback.find(post, Date.parse('2026-12-29T05:10:15Z'))).toEqual(refused)
  expect(execFile.mock.calls).toHaveLength(before)
  expect(gh).not.toHaveBeenCalled()
  expect(record).not.toHaveBeenCalled()
})

it('beendet gh mit dem Signal und meldet den Abbruch als fehlende Antwort', async () => {
  vi.stubEnv('ProgramFiles', 'C:\\Programme')
  execFile.mockImplementation(
    (_file: string, _args: string[], { signal }: { signal: AbortSignal }) =>
      new Promise((_resolve, reject) => signal.addEventListener('abort', () => reject(signal.reason)))
  )
  const stop = new AbortController()
  const answer = systemGh(['api', 'user'], stop.signal)
  expect(execFile).toHaveBeenCalledOnce()
  expect(execFile.mock.lastCall?.[2]).toMatchObject({ encoding: 'utf8' })
  stop.abort()
  expect(await answer).toBeUndefined()
})

it.each([
  ['gh: API rate limit exceeded for user ID 1. (HTTP 403)', 'rate-limit'],
  ['error connecting to api.github.com', 'offline'],
  ['gh: Server Error (HTTP 500)', 'unavailable']
])('nennt neben der fehlenden Antwort den Grund: %s', async (stderr, reason) => {
  vi.stubEnv('ProgramFiles', 'C:\\Programme')
  execFile.mockRejectedValue(Object.assign(new Error('gh'), { code: 1, stderr }))
  const failed = vi.fn()
  expect(await systemGh(['api', 'user'], undefined, failed)).toBeUndefined()
  expect(failed.mock.calls).toEqual([[reason]])
})

it('behält beim Schreiben die Prozessgrenzen und wertet die Zeitgrenze als offenen Ausgang', async () => {
  const author = { id: 8, login: 'Ada' }
  const gh = createFeedbackGitHub(() => ({ file: process.execPath, before: ['-e', ''] }))
  execFile
    .mockResolvedValueOnce({
      stdout: 'HTTP/2.0 200 OK\nDate: Tue, 29 Dec 2026 05:10:15 GMT\r\n\r\n' + JSON.stringify(author)
    })
    .mockImplementationOnce(() =>
      Object.assign(Promise.reject({ killed: true, code: null, stderr: 'Zeitgrenze' }), {
        child: { stdin: new PassThrough() }
      })
    )
  expect(await gh.create({ author, title: 'Idee', body: 'Vorschlag' }, () => true)).toEqual({ reason: 'unclear' })
  const options = execFile.mock.lastCall?.[2]
  expect(options).toMatchObject({ timeout: 25000, maxBuffer: 2 * 1024 * 1024, windowsHide: true, encoding: 'buffer' })
  expect(options.shell).toBeFalsy()
})

it('teilt eine Gesamtfrist über Konto, Seitenwechsel und beide Suchläufe', async () => {
  const author = { id: 8, login: 'Ada' }
  const headers = 'HTTP/2.0 200 OK\nDate: Tue, 29 Dec 2026 05:10:15 GMT\r\n\r\n'
  const row = {
    user: author,
    title: 'Alt',
    body: null,
    created_at: '2026-12-29T05:10:14Z',
    number: 42,
    html_url: 'https://github.com/MichaelKayos/Minimap/issues/42'
  }
  const page = { stdout: headers + JSON.stringify([row]) }
  const gh = createFeedbackGitHub(() => ({ file: process.execPath, before: [] }))
  const deadline = new AbortController()
  const external = new AbortController()
  const timer = vi.spyOn(AbortSignal, 'timeout').mockReturnValue(deadline.signal)
  const before = execFile.mock.calls.length
  try {
    execFile
      .mockResolvedValueOnce({ stdout: headers + JSON.stringify(author) })
      .mockRejectedValueOnce({ code: 'ERR_CHILD_PROCESS_STDIO_MAXBUFFER', stdout: Buffer.from([0xf0]) })
      .mockResolvedValueOnce(page)
      .mockImplementationOnce(async () => {
        deadline.abort()
        return page
      })
    const post = { author, title: 'Idee', body: 'Vorschlag' }
    expect(await gh.find(post, Date.parse('2026-12-29T05:10:15Z'), external.signal)).toEqual({ reason: 'unavailable' })
    expect(timer.mock.calls).toEqual([[100_000]])
    const calls = execFile.mock.calls.slice(before)
    expect(calls).toHaveLength(4)
    const combined = calls[0]![2].signal
    expect(combined.aborted).toBe(true)
    expect(external.signal.aborted).toBe(false)
    for (const [, , options] of calls) {
      expect(options.signal).toBe(combined)
      expect(options).toMatchObject({ timeout: 25000, maxBuffer: 2 * 1024 * 1024, encoding: 'buffer' })
    }
  } finally {
    timer.mockRestore()
  }
})

it('bewahrt den bestätigten Link, auch wenn unmittelbar nach dem POST das Fenster schließt', async () => {
  const author = { id: 8, login: 'Ada' }
  const url = 'https://github.com/MichaelKayos/Minimap/issues/42'
  const stop = new AbortController()
  const gh = createFeedbackGitHub(() => ({ file: process.execPath, before: [] }))
  const headers = 'HTTP/2.0 200 OK\nDate: Tue, 29 Dec 2026 05:10:15 GMT\r\n\r\n'
  const record = vi.fn(() => true)
  execFile.mockResolvedValueOnce({ stdout: headers + JSON.stringify(author) }).mockImplementationOnce(() => {
    const sent = Promise.resolve({ stdout: JSON.stringify({ number: 42, html_url: url, user: author }) })
    // Die CLI lieferte eine vollständige Antwort. Erst vor ihrer Auswertung endete das Fenster.
    queueMicrotask(() => stop.abort())
    return Object.assign(sent, { child: { stdin: new PassThrough() } })
  })
  const result = await gh.create({ author, title: 'Idee', body: 'Vorschlag' }, record, stop.signal)
  expect(stop.signal.aborted).toBe(true)
  expect(record).toHaveBeenCalledExactlyOnceWith(Date.parse('2026-12-29T05:10:15Z'))
  expect(result).toEqual({ value: { number: 42, url } })
})
