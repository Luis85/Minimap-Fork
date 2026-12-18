// Der Einstieg des MCP-Prozesses (`server.ts`): startet den Server über stdio mit der Umgebung des
// Prozesses und beendet ihn, sobald der Server endet.
import { afterEach, expect, it, vi } from 'vitest'

const run = vi.fn(async (_io: object) => undefined)
vi.mock('@src/main/adapters/interactions-mcp/server-run', () => ({ runInteractionsServer: run }))
vi.mock('@modelcontextprotocol/sdk/server/stdio.js', () => ({
  StdioServerTransport: class {
    readonly kind = 'stdio'
  }
}))

afterEach(() => void vi.restoreAllMocks())

it('startet über stdio mit Umgebung, Prozess-IDs und Ordner und endet danach', async () => {
  const exit = vi.spyOn(process, 'exit').mockImplementation((() => undefined) as never)
  await import('@src/main/adapters/interactions-mcp/server')
  await vi.waitFor(() => expect(exit).toHaveBeenCalledWith(0))
  expect(run).toHaveBeenCalledWith(
    expect.objectContaining({
      env: process.env,
      transport: { kind: 'stdio' },
      input: process.stdin,
      pid: process.pid,
      ppid: process.ppid,
      cwd: process.cwd()
    })
  )
})
