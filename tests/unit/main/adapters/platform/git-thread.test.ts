import { EventEmitter } from 'node:events'
import { describe, expect, it } from 'vitest'
import { gitThread } from '@src/main/adapters/platform/git-thread'
import { gitHandler, type GitThreadRequest } from '@src/main/adapters/platform/git-worker'

const env = { PATH: process.env['PATH'] }
const node = (script: string) => ['-e', script]

/** Der Worker im selben Prozess; `asked` zählt, was ihn erreichte. */
function inProcess() {
  const thread = new EventEmitter()
  const asked: GitThreadRequest[] = []
  const handle = gitHandler((answer) => thread.emit('message', answer))
  const postMessage = (request: GitThreadRequest) => {
    asked.push(request)
    handle(structuredClone(request))
  }
  return { asked, thread, start: () => Object.assign(thread, { postMessage }) }
}

describe('gitThread', () => {
  it('startet im Worker und gibt jedem Aufruf seine eigene Antwort', async () => {
    const { asked, start } = inProcess()
    const run = gitThread(start)
    const answers = await Promise.all(
      ['eins', 'zwei'].map((text) =>
        run(process.execPath, node(`process.stdout.write("${text}")`), { env, timeoutMs: 10_000 })
      )
    )
    expect(answers).toEqual([
      { stdout: 'eins', stderr: '', exitCode: 0 },
      { stdout: 'zwei', stderr: '', exitCode: 0 }
    ])
    expect(asked).toHaveLength(2)
  })

  it('bricht über das Signal ab', async () => {
    const run = gitThread(inProcess().start)
    const controller = new AbortController()
    const { signal } = controller
    const running = run(process.execPath, node('setTimeout(() => {}, 10_000)'), { env, timeoutMs: 10_000, signal })
    controller.abort()
    expect(await running).toEqual({ reason: 'failed' })
    expect(await run(process.execPath, node(''), { env, timeoutMs: 10_000, signal })).toEqual({ reason: 'failed' })
  })

  it('endet der Worker, scheitert das Offene, und danach startet Git direkt', async () => {
    const { asked, thread, start } = inProcess()
    const run = gitThread(start)
    const running = run(process.execPath, node('setTimeout(() => {}, 200)'), { env, timeoutMs: 10_000 })
    thread.emit('exit')
    expect(await running).toEqual({ reason: 'failed' })
    const direct = await run(process.execPath, node('process.stdout.write("ok")'), { env, timeoutMs: 10_000 })
    expect(direct).toMatchObject({ stdout: 'ok' })
    expect(asked).toHaveLength(1)
  })

  it('ohne gebaute Worker-Datei startet Git direkt', async () => {
    const run = gitThread()
    expect(await run(process.execPath, ['--version'], { env, timeoutMs: 10_000 })).toMatchObject({ exitCode: 0 })
  })
})
