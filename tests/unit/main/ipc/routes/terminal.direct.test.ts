import { describe, expect, it, vi } from 'vitest'
import type { Page } from '@src/main/ports/page'
import { sid } from '@tests/fakes/session-id'
import { ENVIRONMENT, world } from './terminal-route-harness'

function fakePage(id: number): Page & { send: ReturnType<typeof vi.fn> } {
  return { id, isDestroyed: () => false, send: vi.fn() } as unknown as Page & { send: ReturnType<typeof vi.fn> }
}

describe('Route terminal.attach für direkte PTY-Sessions (gemini-integration/04)', () => {
  it('spawnt eine reservierte direkte Session mit ihrem vorbereiteten Befehl', async () => {
    const app = world()
    const page = fakePage(1)
    const sessionId = sid('gemini-direkt-1')
    const done = app.terminals.beginStart(page, ENVIRONMENT, 'posix')
    const command = { file: '/opt/homebrew/bin/agy', args: ['--mode', 'auto'], env: {}, startMarker: null }
    done({
      id: sessionId,
      direct: true,
      directCommand: { command, cwd: ENVIRONMENT },
      launch: { root: ENVIRONMENT, cwd: ENVIRONMENT }
    })

    const result = await app.attach(sessionId, page)
    expect(result).toEqual({ ok: true, attached: true })
    expect(app.ptys.spawned).toHaveLength(1)
    expect(app.ptys.spawned[0]?.request.file).toBe('/opt/homebrew/bin/agy')
  })

  it('lehnt eine direkte Session ab, wenn kein vorbereiteter Befehl hinterlegt ist', async () => {
    const app = world()
    const page = fakePage(2)
    const sessionId = sid('gemini-direkt-ohne-befehl')
    const done = app.terminals.beginStart(page, ENVIRONMENT, 'posix')
    done({ id: sessionId, direct: true, launch: { root: ENVIRONMENT, cwd: ENVIRONMENT } })

    const result = await app.attach(sessionId, page)
    expect(result).toMatchObject({ ok: false, failure: { kind: 'elsewhere' } })
    expect(app.ptys.spawned).toHaveLength(0)
  })
})
