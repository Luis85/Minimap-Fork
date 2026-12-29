// updates/03: Der NSIS-Installer trifft auch gleichnamige Agentenserver. Die echte Prozessaufnahme läuft
// in will-quit der App mit Fenstern und lokalem Crashpad. Die CI fährt diesen Fall in der Stufe real.
import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js'
import { cp, mkdir, readFile, rename, rm } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { basename, dirname, join, resolve } from 'node:path'
import { definedEnvironment } from '../support/app-process.mjs'
import { e2eRoot, expect, page, restartApp, test } from '../support/harness.mjs'

const bin = join(e2eRoot, 'update-bin')
const program = join(bin, 'Minimap.exe')
const report = join(e2eRoot, 'profile', 'will-quit.json')
const measuring = { args: ['--measure-update-processes'] }

/** Der zweite Testbau enthält denselben stdio-Einstieg wie das Paket (wie in serve-terminal.mjs). */
async function agentServer() {
  const root = join(e2eRoot, 'update-agent')
  const profile = join(root, 'profile')
  await mkdir(profile, { recursive: true })
  const env = definedEnvironment()
  for (const key of ['MINIMAP_AGENT_TOKEN', 'MINIMAP_CLIENT_TOKEN', 'MINIMAP_AGENT_DOOR']) delete env[key]
  const client = new Client({ name: 'update-probe', version: '1.0.0' })
  const transport = new StdioClientTransport({
    command: program,
    args: [
      resolve(import.meta.dirname, '../../../out-e2e/main/index.js'),
      '--minimap-mcp-server=minimap',
      '--user-data-dir=' + profile
    ],
    env: { ...env, APPDATA: profile, MINIMAP_E2E_ROOT: root }
  })
  try {
    await client.connect(transport)
    expect(client.getServerVersion()?.name).toBe('minimap')
    return { client, transport }
  } catch (error) {
    await client.close()
    throw error
  }
}

/** @param {string[]} expected */
async function verify(expected) {
  const result = JSON.parse(await readFile(report, 'utf8'))
  await rm(report)
  console.log('Windows will-quit', result)
  expect(result.error).toBeUndefined()
  // PowerShell muss für ausgeblendete Befehlszeilen null liefern. Ein leeres Objekt macht die Aufnahme unlesbar.
  expect(result.nullCommandLine).toBe(true)
  expect(result.handlers).toEqual(expect.arrayContaining([expect.any(Number)]))
  expect(result.foreign).toEqual(expected)
}

test(
  'Minimap beenden › Windows unterscheidet den eigenen Absturzmelder vom Agentenserver',
  { tag: '@nur-windows' },
  async () => {
    // Vier Neustarts, davon drei mit PowerShell in will-quit.
    test.setTimeout(120_000)
    const electron = String(createRequire(import.meta.url)('electron'))
    await rm(bin, { recursive: true, force: true, maxRetries: 5 })
    await rm(report, { force: true })
    await cp(dirname(electron), bin, { recursive: true })
    await rename(join(bin, basename(electron)), program)
    // Unter dem Namen Minimap.exe sucht jobObjectAddon wie im installierten Paket unter resources.
    await cp(
      resolve(import.meta.dirname, '../../../native/job-object/prebuilds/win32-x64/job_object.node'),
      join(bin, 'resources', 'job-object', 'job_object.node')
    )
    await restartApp(measuring)
    await test.step('Ohne Agentenserver bleibt kein fremdes Programm übrig', async () => {
      await restartApp(measuring)
      await verify([])
    })
    await test.step('Ein laufender Server derselben Minimap.exe bleibt als einziges Hindernis übrig', async () => {
      const { client, transport } = await agentServer()
      try {
        const pid = transport.pid
        expect(pid).toBeGreaterThan(0)
        await restartApp({ args: [...measuring.args, '--measure-update-logoff'] })
        await client.ping()
        expect(transport.pid).toBe(pid)
        await verify(['Minimap.exe'])
      } finally {
        await client.close()
      }
    })
    await test.step('Abmeldung beim Prüfen verhindert die Installation und der Wartehinweis schließt sich', async () => {
      const file = join(e2eRoot, 'profile', 'update-logoff.json')
      await rm(file, { force: true })
      await expect(page().locator('.update-entry')).toContainText('0.2.0')
      await restartApp()
      const result = JSON.parse(await readFile(file, 'utf8'))
      console.log('Windows updateWait', result)
      expect(result).toEqual({ queried: true, stopped: true, state: 'closed' })
      await rm(file)
    })
    await rm(bin, { recursive: true, force: true, maxRetries: 5 })
  }
)
