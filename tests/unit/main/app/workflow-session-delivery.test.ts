import { describe, it, expect, vi } from 'vitest'
import { absolutePath } from '@src/shared/brands'
import { fakePage } from '@tests/fakes/page'
import { sid } from '@tests/fakes/session-id'
import { createPromptPort } from '@src/main/app/workflow-session-delivery'

const environment = absolutePath('/a')
const sessionId = sid('abc')
function setup(attach = true) {
  const page = fakePage(1)
  const start = vi.fn(async () => ({ ok: true as const, sessionId }))
  const resume = vi.fn(async () => ({ outcome: 'resumed' as const }))
  const scope = { alive: true }
  const terminals = {
    terminalOwner: () => (attach ? page : undefined),
    beginPrompt: vi.fn(() => true),
    endPrompt: vi.fn(),
    isStopping: () => !attach,
    terminalForInput: () => undefined
  }
  const list = {
    environmentSessions: async () => [{ id: sessionId, title: 'Review', cwd: '/a', archived: false, lastActivity: 1 }],
    isInboxSession: async () => false,
    listedAfresh: async () => undefined,
    schedulePush: vi.fn()
  }
  const port = createPromptPort({ start, resume, scopeOf: () => scope, project: () => environment, terminals, list })
  const request = { environment, page, prompt: 'Lies README.md', target: 'new', readOnly: true }
  return { port, request, scope, terminals, start, resume }
}
describe('Interaktive Zustellung im Fenster', () => {
  it('startet mit der freigegebenen Einschränkung und zeigt das reservierte Terminal', async () => {
    const { port, request, start } = setup()
    expect(await port.send(request)).toEqual({ sessionId })
    expect(start).toHaveBeenCalledWith(
      request,
      expect.objectContaining({ permissionMode: 'plan', prompt: 'Lies README.md' })
    )
    expect(request.page.send).toHaveBeenCalledWith('terminal.show', sessionId)
  })
  it('bestätigt einen Start nach Fensterverlust nicht', async () => {
    const { port, request, scope, start } = setup()
    const pending = port.send(request)
    scope.alive = false
    expect(await pending).toEqual({ reason: 'unknown' })
    expect(start).toHaveBeenCalledTimes(1)
    expect(request.page.send).not.toHaveBeenCalled()
  })
  it('verweigert fremde Umgebungen und Steuerzeichen vor dem Start', async () => {
    const { port, request, start } = setup()
    expect(await port.send({ ...request, environment: absolutePath('/fremd') })).toEqual({ reason: 'fail' })
    expect(await port.send({ ...request, prompt: 'text\rmehr' })).toEqual({ reason: 'fail' })
    expect(start).not.toHaveBeenCalled()
  })
  it('setzt vor der Zustellung fort und gibt die Eingabe bei ungewissem Ausgang frei', async () => {
    const { port, request, resume, terminals } = setup(false)
    expect(await port.send({ ...request, target: 'selected:abc' })).toEqual({ reason: 'unknown' })
    expect(resume).toHaveBeenCalledTimes(1)
    expect(terminals.endPrompt).toHaveBeenCalledWith(sessionId)
  })
  it('erzwingt bei Name und Auswahl dieselbe Reservierung und schreibt nie in ein anderes Fenster', async () => {
    const { port, request, terminals, resume } = setup()
    terminals.beginPrompt.mockReturnValueOnce(false)
    expect(await port.send({ ...request, target: 'named:Review' })).toEqual({ reason: 'fail' })
    terminals.terminalOwner = () => fakePage(2)
    expect(await port.send({ ...request, target: 'selected:abc' })).toEqual({ reason: 'fail' })
    expect(terminals.beginPrompt.mock.calls).toEqual([[sessionId], [sessionId]])
    expect(terminals.endPrompt).toHaveBeenCalledTimes(1)
    expect(resume).not.toHaveBeenCalled()
  })
})
