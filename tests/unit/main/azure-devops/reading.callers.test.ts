/**
 * Was beim Lesen eines Pull Requests an Azure DevOps hinausgeht (git/14, E288): je Plattform, gekoppelt und ohne Kopplung,
 * für jede Art von Aufrufer. Nur über die bestätigte Verbindung, dafür ohne Klick.
 */
import { describe, expect, it } from 'vitest'
import { codex, owner, ownAgent } from '@tests/support/agent-api-example'
import { PATCH } from '@tests/support/pull-request-world'
import { azureWorld } from './reading.testutil'

describe.each([
  ['Mensch am Fenster', owner],
  ['Agent über MCP', codex],
  ['Minimap-Agent', ownAgent]
] as const)('%s', (_name, caller) => {
  /** `provider`: wie oft der Anbieter gefragt wurde, `az`: der Dienst, `pulls`: davon nach dem Pull Request. */
  async function inspected(id: string, given: Parameters<typeof azureWorld>[0]) {
    const { inspect, asked, sent, azure } = azureWorld(given)
    const answer = await inspect(caller, id)
    return { answer, provider: asked(), az: sent(), pulls: azure.pullRequest.mock.calls.length }
  }

  it('GitHub: fragt Azure DevOps nie, gekoppelt oder nicht', async () => {
    const given = { origin: 'github' } as const
    expect(await inspected('hub', given)).toMatchObject({ answer: { value: { login: 'Ada' } }, provider: 0, az: 0 })
    expect(await inspected('lokal', given)).toMatchObject({ answer: { value: { diff: PATCH } }, provider: 0, az: 0 })
  })

  it('Azure DevOps: liest den gekoppelten ohne Klick mit einer Frage an den Anbieter', async () => {
    expect(await inspected('azure', {})).toMatchObject({ answer: { value: { login: 'Kim' } }, provider: 1, pulls: 1 })
    expect(await inspected('lokal', {})).toMatchObject({ answer: { value: { diff: PATCH } }, provider: 1, pulls: 0 })
  })

  it('ohne bestätigte Verbindung: kein Aufruf an den Dienst, der Anbieter höchstens einmal gefragt', async () => {
    const coupled = await inspected('azure', { confirmed: false })
    expect(coupled).toMatchObject({ answer: { value: { remoteProblem: 'not-connected' } }, provider: 1, az: 0 })
    const local = await inspected('lokal', { confirmed: false })
    expect(local).toMatchObject({ answer: { value: { diff: PATCH } }, az: 0 })
    expect(local.provider).toBeLessThanOrEqual(1)
    expect(local.answer).not.toHaveProperty('value.remoteProblem')
  })
})
