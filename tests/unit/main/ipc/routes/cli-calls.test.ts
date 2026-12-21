/**
 * Vertrag `cliCalls.*` (cli-aufrufe/08): Schreiben, auch der Zusatzvariablen, und Lesen nur aus dem Fenster; der
 * Erweiterungs-Host und lokale Verbindungen (CLI `minimap`, Agenten-API) werden abgewiesen.
 */
import { describe, expect, it, vi } from 'vitest'
import { routeCliCalls } from '@src/main/ipc/routes/cli-calls'
import { createCliCallOverrides } from '@src/main/cli-calls'
import type { Connection } from '@src/main/ports/connection'
import { AGENT_OPERATIONS } from '@src/shared/agent-api/catalog'
import { cliCalls as contract } from '@src/shared/contract/cli-calls'
import { CLIENT_KINDS } from '@src/shared/contract/define'
import { Failed } from '@src/shared/failure'
import { memoryAppData } from '@tests/fakes/app-data'
import { fakeConnection, fakePage } from '@tests/fakes/connection'
import { routeHarness } from '@tests/support/route-harness'

function setup() {
  const { appData } = memoryAppData()
  const overrides = createCliCallOverrides({ appData, log: { info: vi.fn(), warn: vi.fn() } })
  const page = fakePage(1)
  const harness = routeHarness<Connection>((router) => routeCliCalls(router, overrides, { pages: () => [page] }))
  return { harness, page }
}

const variables = {
  part: 'env' as const,
  variables: [{ name: 'HTTPS_PROXY', value: 'http://proxy', secret: true as const }]
}

describe('Vertrag cliCalls.* (cli-aufrufe/08)', () => {
  it('jeder Eintrag nimmt nur Fenster an', () => {
    for (const entry of Object.values(contract)) expect(entry.clients, entry.channel).toEqual(['window'])
  })

  it.each(CLIENT_KINDS.filter((kind) => kind !== 'window'))(
    'weist %s beim Schreiben, Zurücksetzen und Lesen ab, ohne zu speichern',
    async (kind) => {
      const { harness, page } = setup()
      const sender = fakeConnection(`${kind}-1`, kind)
      for (const call of [
        harness.call(contract.setOverride, { path: 'claude.chat', change: variables }, sender),
        harness.call(
          contract.setOverride,
          { path: 'claude.chat', change: { part: 'entry', entry: 'setting-sources', value: 'absent' } },
          sender
        ),
        harness.call(contract.resetOverride, { scope: 'provider', provider: 'claude' }, sender),
        harness.call(contract.preview, { path: 'claude.chat' }, sender)
      ])
        await expect(call).rejects.toSatisfy((error) => error instanceof Failed && error.failure.kind === 'refused')
      expect(await harness.call(contract.preview, { path: 'claude.chat' }, page)).toMatchObject({ overrides: {} })
    }
  )

  it('die Agenten-API und damit die CLI minimap kennen keine Operation auf CLI-Aufrufen', () => {
    expect(AGENT_OPERATIONS.map((operation) => operation.id).filter((id) => /cli|call/i.test(id))).toEqual([])
  })

  it('ein Fenster ändert, sieht die Vorschau mit gekürztem Geheimnis und setzt zurück; Änderungen gehen an alle Seiten', async () => {
    const { harness, page } = setup()
    await expect(harness.call(contract.setOverride, { path: 'claude.chat', change: variables }, page)).resolves.toEqual(
      {
        saved: true
      }
    )
    expect(page.send).toHaveBeenCalledWith(contract.changed.channel, { paths: ['claude.chat'] })
    const read = await harness.call(contract.preview, { path: 'claude.chat' }, page)
    if ('reason' in read) throw new Error(read.reason)
    expect(read.preview.env[0]).toEqual({ name: 'HTTPS_PROXY', value: '…', secret: true, fixed: false })
    expect(read.overrides.env).toEqual(variables.variables)
    const locked = { part: 'extra' as const, args: ['--permission-mode', 'acceptEdits'] }
    await expect(harness.call(contract.setOverride, { path: 'claude.chat', change: locked }, page)).resolves.toEqual({
      reason: 'flag-locked'
    })
    await expect(harness.call(contract.resetOverride, { scope: 'env', path: 'claude.chat' }, page)).resolves.toEqual({
      saved: true
    })
    expect(await harness.call(contract.preview, { path: 'claude.chat' }, page)).toMatchObject({ overrides: {} })
  })
})
