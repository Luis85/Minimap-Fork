/**
 * Wer die Einzelheiten eines Pull Requests liest und was dabei hinausgeht (git/14, E288): je Plattform, gekoppelt und ohne
 * Kopplung, für jede Art von Aufrufer. Azure DevOps nur über die bestätigte Verbindung, dafür ohne Klick.
 */
import { describe, expect, it } from 'vitest'
import { codex, owner, ownAgent } from '@tests/support/agent-api-example'
import { gateOfPullRequests } from '@tests/support/pull-request-operations'
import { PATCH, pullRequestWorld } from '@tests/support/pull-request-world'

const seen = () => ({ ok: true, level: 'see' }) as const
const access = { check: seen, peek: seen, onChange: () => ({ dispose: () => {} }) }

describe.each([
  ['Mensch am Fenster', owner],
  ['Agent über MCP', codex],
  ['Minimap-Agent', ownAgent]
] as const)('%s', (_name, caller) => {
  /** Fragt mit „Sehen“ nach einem Pull Request; `provider`: wie oft der Anbieter gefragt wurde, `az`: der Dienst. */
  async function inspected(id: string, given: Parameters<typeof pullRequestWorld>[0]) {
    const { given: parts, service, provider, asked, azure, gh } = pullRequestWorld(given)
    const gate = gateOfPullRequests(parts, access, service)
    const call = { operation: 'pull-requests.inspect', input: { id } }
    const answer = await (caller.kind === 'owner'
      ? gate.forWindow.answer({ ...call, caller } as never)
      : gate.answer({ ...call, caller }))
    return {
      answer,
      provider: [provider.inspect, provider.list, provider.account].flatMap(({ mock }) => mock.calls).length,
      az: asked(),
      pulls: azure.pullRequest.mock.calls.length,
      gh: gh.mock.calls.map(([args]) => args[3])
    }
  }

  it('GitHub: liest die Einzelheiten des gekoppelten; ohne Kopplung nur das Konto, Azure DevOps nie', async () => {
    const coupled = await inspected('hub', { origin: 'github' })
    expect(coupled).toMatchObject({ answer: { value: { login: 'Ada' } }, provider: 0, az: 0 })
    expect(coupled.gh).toContain('repos/acme/shop/pulls/7')
    const local = await inspected('lokal', { origin: 'github' })
    expect(local).toMatchObject({ answer: { value: { diff: PATCH } }, provider: 0, az: 0, gh: ['user'] })
  })

  it('Azure DevOps: liest sie ohne Klick und fragt den Anbieter je Aufruf einmal', async () => {
    const coupled = await inspected('azure', { origin: 'azure' })
    expect(coupled).toMatchObject({ answer: { value: { login: 'Kim' } }, provider: 1, pulls: 1, gh: [] })
    const local = await inspected('lokal', { origin: 'azure' })
    expect(local).toMatchObject({ answer: { value: { diff: PATCH } }, provider: 1, pulls: 0, gh: [] })
  })

  it('Azure DevOps ohne bestätigte Verbindung: kein Aufruf an den Dienst, der Anbieter höchstens einmal gefragt', async () => {
    const coupled = await inspected('azure', { origin: 'azure', confirmed: false })
    expect(coupled).toMatchObject({ answer: { value: { remoteProblem: 'not-connected' } }, provider: 1, az: 0, gh: [] })
    const local = await inspected('lokal', { origin: 'azure', confirmed: false })
    expect(local).toMatchObject({ answer: { value: { diff: PATCH } }, az: 0, gh: [] })
    expect(local.provider).toBeLessThanOrEqual(1)
    expect(local.answer).not.toHaveProperty('value.remoteProblem')
  })
})
