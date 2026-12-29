/** `systemGh` mit einem Ersatz für das Programm: Der Abbruch erreicht den Prozess und wird nie zur Ausnahme. */
import { afterEach, expect, it, vi } from 'vitest'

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

it('verwendet mit einem Testzugang für Feedback nie das installierte gh', async () => {
  const { createGitHubClient } = await import('@src/main/adapters/github-cli')
  const gh = vi.fn(async () => ({ id: 8, login: 'Ada' }))
  const { feedback } = createGitHubClient(gh)
  const post = { author: { id: 8, login: 'Ada' }, title: 'Idee', body: 'Vorschlag' }
  const before = execFile.mock.calls.length
  expect(await feedback.account()).toEqual({ reason: 'gh-missing' })
  expect(await feedback.create(post)).toEqual({ reason: 'gh-missing' })
  expect(await feedback.find(post)).toEqual({ reason: 'gh-missing' })
  expect(execFile.mock.calls).toHaveLength(before)
  expect(gh).not.toHaveBeenCalled()
})

it('beendet gh mit dem Signal und meldet den Abbruch als fehlende Antwort', async () => {
  vi.stubEnv('ProgramFiles', 'C:\\Programme')
  execFile.mockImplementation(
    (_file: string, _args: string[], { signal }: { signal: AbortSignal }) =>
      new Promise((_resolve, reject) => signal.addEventListener('abort', () => reject(signal.reason)))
  )
  const { systemGh } = await import('@src/main/adapters/github-cli/command')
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
  const { systemGh } = await import('@src/main/adapters/github-cli/command')
  const failed = vi.fn()
  expect(await systemGh(['api', 'user'], undefined, failed)).toBeUndefined()
  expect(failed.mock.calls).toEqual([[reason]])
})

it('behält beim Schreiben die Prozessgrenzen und wertet die Zeitgrenze als offenen Ausgang', async () => {
  const { PassThrough } = await import('node:stream')
  const { createFeedbackGitHub } = await import('@src/main/adapters/github-cli/feedback')
  const author = { id: 8, login: 'Ada' }
  const gh = createFeedbackGitHub(() => ({ file: process.execPath, before: ['-e', ''] }))
  execFile.mockResolvedValueOnce({ stdout: JSON.stringify(author) }).mockImplementationOnce(() =>
    Object.assign(Promise.reject({ killed: true, code: null, stderr: 'Zeitgrenze' }), {
      child: { stdin: new PassThrough() }
    })
  )
  expect(await gh.create({ author, title: 'Idee', body: 'Vorschlag' })).toEqual({ reason: 'unclear' })
  const options = execFile.mock.lastCall?.[2]
  expect(options).toMatchObject({ timeout: 25000, maxBuffer: 2 * 1024 * 1024, windowsHide: true, encoding: 'buffer' })
  expect(options.shell).toBeFalsy()
})
