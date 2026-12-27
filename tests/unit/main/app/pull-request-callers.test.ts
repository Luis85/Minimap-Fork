/**
 * Wer die Einzelheiten eines Pull Requests liest und was dabei hinausgeht (git/14, E288): je Plattform, gekoppelt und ohne
 * Kopplung, für jede Art von Aufrufer. Azure DevOps nur über die bestätigte Verbindung, dafür ohne Klick; der Anbieter ist
 * eine Attrappe, die Aufrufe an den Dienst zählt `main/azure-devops/reading.callers.test.ts`.
 */
import { describe, expect, it } from 'vitest'
import { codex, owner, ownAgent } from '@tests/support/agent-api-example'
import { gateOfPullRequests } from '@tests/support/pull-request-operations'
import { PATCH, pullRequestWorld } from '@tests/support/pull-request-world'

const seen = () => ({ ok: true, level: 'see' }) as const
const access = { check: seen, peek: seen, onChange: () => ({ dispose: () => {} }) }

/** Ohne bestätigte Verbindung antwortet der Anbieter auf jede Frage so. */
const unconfirmed = () => {
  const { provider } = pullRequestWorld()
  for (const method of [provider.inspect, provider.list, provider.account])
    method.mockResolvedValue({ reason: 'not-connected' })
  return provider
}

describe.each([
  ['Mensch am Fenster', owner],
  ['Agent über MCP', codex],
  ['Minimap-Agent', ownAgent]
] as const)('%s', (_name, caller) => {
  /** Fragt mit „Sehen“ nach einem Pull Request; `provider`: wie oft der Anbieter gefragt wurde. */
  async function inspected(id: string, given: Parameters<typeof pullRequestWorld>[0]) {
    const { given: parts, service, asked, gh } = pullRequestWorld(given)
    const gate = gateOfPullRequests(parts, access, service)
    const call = { operation: 'pull-requests.inspect', input: { id } }
    const answer = await (caller.kind === 'owner'
      ? gate.forWindow.answer({ ...call, caller } as never)
      : gate.answer({ ...call, caller }))
    return { answer, provider: asked(), gh: gh.mock.calls.map(([args]) => args[3]) }
  }

  it('GitHub: liest die Einzelheiten des gekoppelten; ohne Kopplung nur das Konto, Azure DevOps nie', async () => {
    const coupled = await inspected('hub', { origin: 'github' })
    expect(coupled).toMatchObject({ answer: { value: { login: 'Ada' } }, provider: 0 })
    expect(coupled.gh).toContain('repos/acme/shop/pulls/7')
    const local = await inspected('lokal', { origin: 'github' })
    expect(local).toMatchObject({ answer: { value: { diff: PATCH } }, provider: 0, gh: ['user'] })
  })

  it('Azure DevOps: liest sie ohne Klick und fragt den Anbieter je Aufruf einmal', async () => {
    const coupled = await inspected('azure', { origin: 'azure' })
    expect(coupled).toMatchObject({ answer: { value: { login: 'Kim' } }, provider: 1, gh: [] })
    const local = await inspected('lokal', { origin: 'azure' })
    expect(local).toMatchObject({ answer: { value: { diff: PATCH } }, provider: 1, gh: [] })
  })

  it('Azure DevOps ohne bestätigte Verbindung: der Grund steht da, der Anbieter höchstens einmal gefragt', async () => {
    const coupled = await inspected('azure', { origin: 'azure', provider: unconfirmed() })
    expect(coupled).toMatchObject({ answer: { value: { remoteProblem: 'not-connected' } }, provider: 1, gh: [] })
    const local = await inspected('lokal', { origin: 'azure', provider: unconfirmed() })
    expect(local).toMatchObject({ answer: { value: { diff: PATCH } }, gh: [] })
    expect(local.provider).toBeLessThanOrEqual(1)
    expect(local.answer).not.toHaveProperty('value.remoteProblem')
  })
})
