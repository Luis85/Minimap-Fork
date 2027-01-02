/** Durch die CLI und MCP lesen beide Clients nur ihre eigene Umgebung, ohne Fenster. */
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { it, expect } from 'vitest'
import { sid } from '@tests/fakes/session-id'
import { run, useComposeFolder } from './compose-fakes'
import { project, serveFolders } from './serve-core.board.testutil'

useComposeFolder()

it('liest denselben Analysestand per CLI und MCP, Vorschauen nur im freigegebenen Ordner', async () => {
  const folder = project()
  const other = project()
  const at = Date.now() - 100
  const call = {
    sessionId: sid('a'),
    provider: 'codex',
    name: 'Read',
    at,
    id: 'sample',
    status: 'succeeded',
    result: 'sample-result'
  }
  const entry = { since: at, generation: 'g1', calls: [call] }
  writeFileSync(
    join(run.folder, 'tool-details.json'),
    JSON.stringify({ [folder]: { ...entry, shared: true }, [other]: entry })
  )
  const { ask, mcp } = await serveFolders([folder, other], { level: 'see' })
  const daily = await ask(folder, ['analytics', 'read', '--section', 'daily'])
  expect(daily).toMatchObject({ ok: true, result: { section: 'daily', total: 0, rows: [] } })
  const client = mcp(folder)
  expect(await client('analytics.read', { section: 'daily' })).toEqual(daily)
  expect(await client('analytics.read', { section: 'previews' })).toMatchObject({
    ok: true,
    result: { total: 1, rows: [call] }
  })
  expect(await mcp(other)('analytics.read', { section: 'previews' })).toMatchObject({
    ok: false,
    reason: 'previews-not-shared'
  })
})

it('liest denselben Stand über die MCP-Operationen und lehnt die fremde Umgebung ab', async () => {
  const folder = project()
  const other = project()
  const { mcp } = await serveFolders([folder, other], { level: 'see' })
  const client = mcp(folder)
  const info = await client('analytics.describe')
  expect(info.result).toMatchObject({
    schema: 'minimap.tool-dataset.v1',
    sections: expect.arrayContaining(['calls', 'agents', 'spans', 'searches'])
  })
  const fixed = await client('analytics.snapshot', { range: 7 })
  expect(fixed.ok).toBe(true)
  const snapshot = fixed.result['snapshot']
  expect(snapshot).toMatch(/^[a-f0-9]{64}$/)
  for (const section of ['calls', 'agents', 'spans', 'searches', 'sessions', 'daily']) {
    expect(await client('analytics.read', { section, snapshot, range: 7 })).toMatchObject({
      ok: true,
      result: { section, snapshot, retentionDays: 30 }
    })
  }
  expect(await client('analytics.read', { section: 'previews', snapshot, range: 7 })).toMatchObject({
    reason: 'previews-not-shared'
  })
  expect(await mcp(other)('analytics.read', { section: 'calls', range: 7, snapshot })).toMatchObject({
    reason: 'stale-snapshot'
  })
  const call = 'b'.repeat(64)
  expect(await client('catalog.at', { call, range: 7, snapshot })).toMatchObject({
    ok: true,
    result: { call, snapshot }
  })
  expect(await client('analytics.trace', { call, range: 7, snapshot })).toMatchObject({
    ok: true,
    result: { rows: [], snapshot }
  })
})
