/**
 * Aufzeichnung der Aufrufe von Minimaps eigenen Prozessen (cli-aufrufe/06): der MCP-Server der App
 * (`<app> --minimap-mcp-server=<art> --user-data-dir=…`) je Art, Paket oder Entwicklung und System, die Einträge, die
 * Minimap daraus für Claude (`--mcp-config`) und Codex (`-c`) schreibt, und der Eintrag des Inbox-Programms für Clients
 * (`inbox --environment <pfad>`), wie vor der Migration auf den Katalog, unter `fixtures/cli-aufrufe/minimap-*`. Neu
 * geschrieben wird nur mit `UPDATE_GOLDEN=1`.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { expect, it, vi } from 'vitest'
import { claudeSessionServerConfig, codexSessionServerConfig } from '@src/shared/agent-api/session-server'
import { inboxAccess } from '@src/shared/contract/inbox-access'
import { mcpServerArguments, type McpServerKind } from '@src/shared/mcp/server-switch'
import { routeInboxAccess } from '@src/main/ipc/routes/inbox-access'
import type { WindowConnection as Page } from '@src/main/ports/connection'
import { fakePage } from '@tests/fakes/connection'
import { routeHarness } from '@tests/support/route-harness'

const ROOT = join(import.meta.dirname, '../../../../fixtures/cli-aufrufe')

function expectRecorded(name: string, value: unknown) {
  const file = join(ROOT, name + '.json')
  const bytes = JSON.stringify(value, null, 2) + '\n'
  if (process.env['UPDATE_GOLDEN'] === '1') {
    mkdirSync(dirname(file), { recursive: true })
    writeFileSync(file, bytes)
  }
  expect(bytes, 'Aufzeichnung ' + name).toBe(readFileSync(file, 'utf8'))
}

const KINDS: readonly McpServerKind[] = ['studio', 'extensions', 'minimap', 'work-contexts']
const SYSTEMS = ['win32', 'darwin', 'linux'] as const

it('MCP-Server der App wie aufgezeichnet: je Art, Paket oder Entwicklung und System', () => {
  const calls = KINDS.flatMap((kind) =>
    SYSTEMS.flatMap((system) =>
      [undefined, '/repo/out/main/index.js'].map((entry) => ({
        kind,
        system,
        entry: entry ?? null,
        args: mcpServerArguments({ kind, system, profile: '/daten/server', ...(entry ? { entry } : {}) })
      }))
    )
  )
  expectRecorded('minimap-mcp-server/argumente', calls)
})

it('Einträge für Claude (`--mcp-config`) und Codex (`-c`) wie aufgezeichnet', () => {
  const server = {
    command: '/opt/Minimap/minimap',
    args: mcpServerArguments({ kind: 'minimap', profile: '/daten/agent-api/server/server', system: 'linux' })
  }
  expectRecorded('minimap-mcp-server/eintraege', {
    claude: claudeSessionServerConfig(server),
    codex: codexSessionServerConfig(server)
  })
})

it('Eintrag des Inbox-Programms für Clients wie aufgezeichnet', async () => {
  const route = routeHarness<Page>((router) =>
    routeInboxAccess(router, {
      registry: { environmentOf: vi.fn().mockReturnValue({ path: '/repo', name: 'Test' }) },
      inboxAccess: undefined,
      inboxCoordinator: {
        resolve: vi.fn().mockResolvedValue({ value: { context: '/repo', root: '/repo' } }),
        run: vi.fn(),
        connect: vi.fn()
      },
      appFiles: {
        info: () => ({ packaged: true }),
        bundled: (...names: string[]) => ['/opt/Minimap/resources', ...names].join('/')
      } as never,
      gitFiles: { kind: vi.fn().mockResolvedValue('file') } as never,
      platform: { id: 'linux' }
    })
  )
  const result = await route.call(inboxAccess.configuration, { verify: false }, fakePage(1))
  if (!('value' in result)) return expect.unreachable('keine Konfiguration')
  expectRecorded('minimap-inbox/eintrag', { configuration: result.value.configuration })
})
