/** Der Adapter mit einem Ersatz für `az` als echtem Prozess (`tests/fakes/azure-cli.mjs`); kein Aufruf verlässt den Rechner. */
import { existsSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { azureCliOn, type AzureCliOptions } from '@src/main/adapters/azure-cli'

const system = process.platform === 'win32' ? 'win32' : process.platform === 'darwin' ? 'darwin' : 'linux'
const standIn = join(import.meta.dirname, '../../../../fakes/azure-cli.mjs')
const connection = { organization: 'nordlicht', project: 'Übersicht Süd' }
const SECRET = 'beispielwert-4711-geheim'

// Echte Prozesse starten unter Last langsam. Vor den Tests, sonst gilt es für den laufenden nicht.
vi.setConfig({ testTimeout: 60_000, hookTimeout: 30_000 })

let home: string
beforeEach(() => {
  home = realpathSync(mkdtempSync(join(tmpdir(), 'minimap-az-')))
})
afterEach(() => rmSync(home, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 }))

interface Call {
  args: string[]
  cwd: string
  env: Record<string, string>
}
const calls = (): Call[] => {
  const file = join(home, 'calls.jsonl')
  if (!existsSync(file)) return []
  return readFileSync(file, 'utf8')
    .trim()
    .split('\n')
    .map((line) => JSON.parse(line) as Call)
}

const version = { stdout: JSON.stringify({ 'azure-cli': '2.85.0', extensions: { 'azure-devops': '1.0.3' } }) }
const found = { stdout: JSON.stringify({ id: 'a1', name: 'Übersicht Süd', state: 'wellFormed' }) }

function client(answers: Record<string, object>, options: AzureCliOptions = {}) {
  writeFileSync(join(home, 'az.json'), JSON.stringify({ version, devops: found, ...answers }))
  return azureCliOn(system, {
    home,
    env: { ...process.env, AZURE_DEVOPS_EXT_PAT: SECRET, GITHUB_TOKEN: SECRET },
    program: () => ({ file: process.execPath, before: [standIn] }),
    ...options
  })
}
const never = () => new AbortController().signal
const alive = (pid: number): boolean => {
  try {
    return process.kill(pid, 0)
  } catch {
    return false
  }
}

describe('Port AzureDevOps über az (azure-devops/02)', () => {
  it('bietet nur benannte lesende Vorgänge', () => {
    expect(Object.keys(client({}))).toEqual(['project'])
  })

  it('project: prüft die Erweiterung und liest das Projekt mit genau diesen Argumenten; Umlaute bleiben', async () => {
    expect(await client({}).project(connection, never())).toEqual({ value: { id: 'a1', name: 'Übersicht Süd' } })
    expect(calls().map(({ args }) => args)).toEqual([
      ['version', '--output', 'json'],
      [
        'devops',
        'project',
        'show',
        '--org=https://dev.azure.com/nordlicht',
        '--project=Übersicht Süd',
        '--detect',
        'false',
        '--output',
        'json'
      ]
    ])
  })

  it('läuft im Nutzerordner, ohne Selbstinstallation und Telemetrie, nur mit den aufgezählten Variablen', async () => {
    await client({}).project(connection, never())
    for (const { cwd, env } of calls()) {
      expect(cwd).toBe(home)
      expect(env).toMatchObject({ AZURE_EXTENSION_USE_DYNAMIC_INSTALL: 'no', AZURE_CORE_COLLECT_TELEMETRY: 'no' })
      expect(env['AZURE_DEVOPS_EXT_PAT']).toBe(SECRET)
      expect(env).not.toHaveProperty('GITHUB_TOKEN')
    }
  })

  it('Sonderzeichen einer Shell kommen als Text an', async () => {
    const project = 'Nord !^`(x)'
    await client({}).project({ ...connection, project }, never())
    expect(calls()[1]?.args).toContain(`--project=${project}`)
  })

  it('kein Aufruf mit @pfad auf eine vorhandene Datei, einer Adresse oder einem ungültigen Namen', async () => {
    const file = join(home, 'geheim.txt')
    writeFileSync(file, SECRET)
    const azure = client({})
    for (const value of [
      { ...connection, project: `@${file}` },
      { ...connection, project: '@geheim.txt' },
      { ...connection, project: 'project=@geheim.txt' },
      { ...connection, organization: '@geheim.txt' },
      { ...connection, organization: 'https://evil.example' },
      { ...connection, organization: 'evil.example' },
      { ...connection, organization: 'nordlicht/../evil' }
    ])
      expect(await azure.project(value, never())).toEqual({ reason: 'unavailable' })
    expect(calls()).toEqual([])
  })

  it('ohne az und ohne Erweiterung nennt er den Grund und ruft das Projekt nicht ab', async () => {
    expect(await client({}, { program: () => undefined }).project(connection, never())).toEqual({
      reason: 'program-missing'
    })
    expect(
      await client({}, { program: () => ({ file: join(home, 'fehlt.exe'), before: [] }) }).project(connection, never())
    ).toEqual({ reason: 'program-missing' })
    expect(calls()).toEqual([])
    const bare = client({ version: { stdout: '{"azure-cli":"2.85.0","extensions":{}}' } })
    expect(await bare.project(connection, never())).toEqual({ reason: 'extension-missing' })
    expect(calls().map(({ args }) => args[0])).toEqual(['version'])
  })

  it('ein Fehler ist nur ein Grund: weder Token noch Umgebung stehen im Ergebnis oder im Protokoll', async () => {
    const outputs = (['log', 'info', 'warn', 'error', 'debug'] as const).map((name) => vi.spyOn(console, name))
    const stderr = `Operation returned a 401 status code. ${SECRET} https://nutzer:${SECRET}@dev.azure.com/`
    const results = [
      await client({ devops: { stderr, exitCode: 1 } }).project(connection, never()),
      await client({ devops: { stderr: SECRET, exitCode: 1 } }).project(connection, never()),
      await client({ devops: { stdout: `kein JSON ${SECRET}` } }).project(connection, never())
    ]
    expect(results).toEqual([{ reason: 'signed-out' }, { reason: 'unavailable' }, { reason: 'unavailable' }])
    expect(outputs.flatMap((spy) => spy.mock.calls)).toEqual([])
    for (const { args } of calls()) expect(args.join(' ')).not.toContain(SECRET)
  })

  it('über 32 MB Ausgabe gilt der Dienst als nicht erreichbar', async () => {
    const big = client({ devops: { bytes: 33 * 1024 * 1024 } })
    expect(await big.project(connection, never())).toEqual({ reason: 'unavailable' })
  })

  it('Abbrechen beendet az samt Kindprozess', async () => {
    const controller = new AbortController()
    const running = client({ devops: { hang: true } }).project(connection, controller.signal)
    const file = join(home, 'child.pid')
    await vi.waitFor(() => expect(Number(readFileSync(file, 'utf8'))).toBeGreaterThan(0), { timeout: 30_000 })
    const pid = Number(readFileSync(file, 'utf8'))
    expect(alive(pid)).toBe(true)
    controller.abort()
    expect(await running).toEqual({ reason: 'cancelled' })
    await vi.waitFor(() => expect(alive(pid)).toBe(false), { timeout: 10_000 })
  })

  it('die Zeitgrenze beendet az samt Kindprozess', async () => {
    const slow = client({ version: { hang: true } }, { timeoutMs: 3_000 })
    expect(await slow.project(connection, never())).toEqual({ reason: 'timeout' })
    const pid = Number(readFileSync(join(home, 'child.pid'), 'utf8'))
    await vi.waitFor(() => expect(alive(pid)).toBe(false), { timeout: 10_000 })
  })

  it('ein schon abgebrochener Aufruf startet nichts', async () => {
    expect(await client({}).project(connection, AbortSignal.abort())).toEqual({ reason: 'cancelled' })
    expect(calls()).toEqual([])
  })
})
