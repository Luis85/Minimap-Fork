/**
 * Der Agenten-Turn von Codex im Aufrufkatalog (agent-inbox/17): feste Isolation über `-c`, fehlendes Vertrauen in den
 * Arbeitsordner samt Elternordnern, Sandbox je Profil und die MCP-Server des Threads.
 */
import { expect, it } from 'vitest'
import { composeCall } from '@src/shared/cli-calls/compose'
import { cliCallPath } from '@src/shared/cli-calls/catalog'
import { codexInboxPolicy, codexTurnServers, codexTurnValues } from '@src/shared/cli-calls/codex-turn'
import { launchEnvironment } from '@src/shared/cli-calls/environment'
import { previewCall } from '@src/shared/cli-calls/preview'

const input = { kind: 'rpc-items', value: '' } as const
const projects = (folders: string[], windows: boolean) => {
  const value = codexTurnValues(folders, windows)['config.projects']
  return typeof value === 'object' ? value.value : undefined
}

it('nennt den Arbeitsordner und jeden darüber nicht vertraut, unter Windows klein geschrieben', () => {
  expect(projects(['C:/Repos/Mein Projekt'], true)).toBe(
    '{ "c:\\\\repos\\\\mein projekt" = { trust_level = "untrusted" }, ' +
      '"c:\\\\repos" = { trust_level = "untrusted" }, "c:\\\\" = { trust_level = "untrusted" } }'
  )
  expect(projects(['/Users/a', '/private/a'], false)).toBe(
    ['/Users/a', '/Users', '/', '/private/a', '/private'].reduce(
      (text, folder, index) => text + (index ? ', ' : '') + JSON.stringify(folder) + ' = { trust_level = "untrusted" }',
      '{ '
    ) + ' }'
  )
})

it('schreibt wie Codex nur A bis Z klein, Umlaute bleiben', () => {
  expect(projects(['C:/Projekte/Übung'], true)).toContain('"c:\\\\projekte\\\\Übung" = { trust_level = "untrusted" }')
})

it('schaltet Hooks, Apps, Plugins und Benachrichtigung fest ab und nimmt die Anmeldung mit ChatGPT', () => {
  const plan = composeCall('codex.turn', {}, { values: codexTurnValues(['/repo'], false), input })
  if ('reason' in plan) throw new Error(plan.reason)
  expect(plan.args.slice(0, 3)).toEqual(['app-server', '--listen', 'stdio://'])
  for (const value of [
    'model_provider="openai"',
    'notify=[]',
    'features.hooks=false',
    'features.apps=false',
    'features.plugins=false',
    'web_search="disabled"'
  ])
    expect(plan.args).toContain(value)
  const locked = { entries: { 'config.features.hooks': { value: 'true' } } }
  expect(composeCall('codex.turn', locked, { values: {}, input })).toEqual({ reason: 'flag-locked' })
})

it('erbt die Anmeldung der CLI, aber keinen API-Schlüssel', () => {
  const source = { PATH: 'bin', CODEX_HOME: '/codex', OPENAI_API_KEY: 'x', CODEX_API_KEY: 'x', ACCESS_TOKEN: 'x' }
  expect(launchEnvironment({ path: 'codex.turn', env: {} }, source, false)).toEqual({
    PATH: 'bin',
    CODEX_HOME: '/codex'
  })
})

it('bietet drei Profile, alle mit Sandbox und ohne Netz; full schreibt nur im Ordner', () => {
  expect([...new Set(cliCallPath('codex.turn')!.profiles!.map((row) => row.profile))]).toEqual([
    'read-only',
    'workspace',
    'full'
  ])
  expect(codexInboxPolicy('read-only', '/repo')).toEqual({
    thread: { sandbox: 'read-only', approvalPolicy: 'on-request' },
    turn: { approvalPolicy: 'on-request', sandboxPolicy: { type: 'readOnly', networkAccess: false } }
  })
  const writes = codexInboxPolicy('workspace', '/repo')
  // Schreiben darf erst der Turn: Ein schreibender Thread trüge den Ordner als vertraut beim Nutzer ein.
  expect(writes.thread.sandbox).toBe('read-only')
  expect(writes.turn.sandboxPolicy).toMatchObject({
    type: 'workspaceWrite',
    writableRoots: ['/repo'],
    networkAccess: false
  })
  expect(codexInboxPolicy('full', '/repo')).toEqual(writes)
  for (const profile of ['read-only', 'workspace', 'full'] as const)
    expect(JSON.stringify(previewCall('codex.turn', {}, { id: profile }))).not.toContain('danger')
})

it('schaltet die MCP-Server des Nutzers ab und nennt in V2 nur den der Inbox mit seinen Werkzeugen', () => {
  expect(codexTurnServers(['eigener'])).toEqual({ mcp_servers: { eigener: { enabled: false } } })
  expect(codexTurnServers(['eigener'], { command: '/inbox', args: ['inbox'] })).toEqual({
    mcp_servers: {
      eigener: { enabled: false },
      minimap_inbox: {
        command: '/inbox',
        args: ['inbox'],
        env_vars: ['MINIMAP_INBOX_TURN'],
        enabled: true,
        enabled_tools: ['get_inbox_info', 'list_agents', 'read_thread', 'send_message'],
        default_tools_approval_mode: 'approve'
      }
    }
  })
})
