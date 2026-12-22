import { execFile, spawn } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { promisify } from 'node:util'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { agentPrograms } from '@src/main/adapters/agent-programs'
import { batchArgument, programLaunch, stopProgram } from '@src/main/adapters/agent-programs/batch-launch'

const windowsOnly = 'nur unter Windows: startet eine echte Batch-Datei über cmd.exe'

let root: string
beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'minimap-batch-'))
})
afterEach(() => {
  rmSync(root, { recursive: true, force: true })
})

const platform = {
  id: 'win32' as const,
  shellVariables: async <Name extends string>() => ({}) as Partial<Record<Name, string>>,
  locateClaude: vi.fn(async () => undefined)
}

describe('Batch-Datei über die Shell (cli-aufrufe/07, Q30)', () => {
  it('eine .exe und jedes Programm außerhalb von Windows starten direkt', () => {
    const direct = { args: ['--version'], windowsVerbatimArguments: false, viaShell: false }
    expect(programLaunch('C:\\agy\\agy.exe', ['--version'], 'win32')).toEqual({ file: 'C:\\agy\\agy.exe', ...direct })
    expect(programLaunch('/opt/agy.cmd', ['--version'], 'linux')).toEqual({ file: '/opt/agy.cmd', ...direct })
  })

  it('agy.cmd und .bat unter Windows über cmd.exe /d /s /c, die Zeile unverändert', () => {
    const launch = programLaunch('C:\\Program Files\\agy\\agy.cmd', ['--version'], 'win32', 'C:\\Windows\\cmd.exe')
    expect(launch).toEqual({
      file: 'C:\\Windows\\cmd.exe',
      args: ['/d', '/s', '/c', '"C:\\Program^ Files\\agy\\agy.cmd ^^^"--version^^^""'],
      windowsVerbatimArguments: true,
      viaShell: true
    })
    // Ohne Angabe des Systems zeigt der Pfad Windows: mit Laufwerk oder UNC-Präfix.
    expect(programLaunch('C:\\agy\\agy.BAT', [])?.viaShell).toBe(true)
    expect(programLaunch('\\\\server\\agy\\agy.cmd', [])?.viaShell).toBe(true)
    expect(programLaunch('/opt/agy.cmd', [])?.viaShell).toBe(false)
  })

  it('Zeichen, die cmd.exe auswertet, stehen zweimal geschützt; \\ vor " verdoppelt', () => {
    expect(batchArgument('a & b')).toBe('^^^"a^^^ ^^^&^^^ b^^^"')
    expect(batchArgument('%PATH%')).toBe('^^^"^^^%PATH^^^%^^^"')
    expect(batchArgument('x\\"y\\')).toBe('^^^"x\\\\\\^^^"y\\\\^^^"')
  })

  it('einen Zeilenumbruch oder ein Nullzeichen kann eine Batch-Datei nicht weitergeben: kein Start', () => {
    expect(programLaunch('C:\\agy\\agy.cmd', ['--print=a\nb'], 'win32')).toBeUndefined()
    expect(programLaunch('C:\\agy\\agy.cmd', ['a\0'], 'win32')).toBeUndefined()
    expect(programLaunch('C:\\agy\\agy.exe', ['--print=a\nb'], 'win32')).toBeDefined()
  })

  it('ein gewähltes agy.cmd nennt seine Version', async ({ skip }) => {
    skip(process.platform !== 'win32', windowsOnly)
    const file = join(root, 'agy.cmd')
    writeFileSync(file, '@echo 1.4.2\r\n')
    expect(await agentPrograms(platform).version('antigravity', file)).toContain('1.4.2')
  })

  it('ein gewähltes codex.cmd bleibt ohne Antwort und damit program-incompatible', async ({ skip }) => {
    skip(process.platform !== 'win32', windowsOnly)
    const file = join(root, 'codex.cmd')
    writeFileSync(file, '@echo codex-cli 0.175.0\r\n')
    expect(await agentPrograms(platform).version('codex', file)).toBeUndefined()
  })

  it('Argumente kommen durch die Batch-Datei als Text an, nichts davon wird ausgeführt', async ({ skip }) => {
    skip(process.platform !== 'win32', windowsOnly)
    const script = join(root, 'echo.js')
    writeFileSync(script, 'process.stdout.write(JSON.stringify(process.argv.slice(2)))')
    mkdirSync(join(root, 'mit leer'))
    const shim = join(root, 'mit leer', 'agy.cmd')
    writeFileSync(shim, `@node "%~dp0..\\echo.js" %*\r\n`)
    const hostile = ['a & echo x', '%PATH%', 'sag "hallo"', 'ende\\', '!x!', '^b', '<in> | out', 'zwei Wörter', '']
    const launch = programLaunch(shim, hostile, 'win32')!
    const { stdout } = await promisify(execFile)(launch.file, launch.args, {
      windowsVerbatimArguments: launch.windowsVerbatimArguments,
      windowsHide: true
    })
    expect(JSON.parse(String(stdout))).toEqual(hostile)
  })

  it('Beenden trifft über die Shell auch das Programm darunter', async ({ skip }) => {
    skip(process.platform !== 'win32', windowsOnly)
    const pidFile = join(root, 'pid')
    writeFileSync(
      join(root, 'wait.js'),
      `require('fs').writeFileSync(process.argv[2], String(process.pid)); setInterval(() => {}, 1000)`
    )
    writeFileSync(join(root, 'agy.cmd'), `@node "%~dp0wait.js" %*\r\n`)
    const launch = programLaunch(join(root, 'agy.cmd'), [pidFile], 'win32')!
    const child = spawn(launch.file, launch.args, {
      windowsVerbatimArguments: true,
      windowsHide: true,
      stdio: 'ignore'
    })
    await vi.waitFor(() => expect(readFileSync(pidFile, 'utf8')).toMatch(/^\d+$/), { timeout: 10_000 })
    const inner = Number(readFileSync(pidFile, 'utf8'))
    const closed = new Promise((resolve) => child.on('close', resolve))
    stopProgram(child, launch, 'SIGTERM')
    await closed
    await vi.waitFor(() => expect(() => process.kill(inner, 0)).toThrow(), { timeout: 10_000 })
  })
})
