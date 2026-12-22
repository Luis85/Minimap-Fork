/**
 * Der Port `AgentPrograms` (cli-aufrufe/07, ADR 0045): die eine automatische Suche je Anbieter und die Probe
 * `--version` aus dem Katalog. Claude sucht die Plattform (Login-Shell unter macOS und Linux, ADR 0007; `claude.exe`
 * vor `.cmd` unter Windows). Codex und `agy` liegen im PATH der Benutzerumgebung (unter macOS und Linux der der
 * Login-Shell) und in den Ordnern, in die ihre Installation sie legt; ein relativer Eintrag im PATH zählt nie, der
 * Arbeitsordner kann zu einem fremden Projekt gehören.
 */
import { execFile } from 'node:child_process'
import { constants } from 'node:fs'
import { access, stat } from 'node:fs/promises'
import { homedir } from 'node:os'
import { isAbsolute, join } from 'node:path'
import { promisify } from 'node:util'
import { agyProbeValues } from '../../../shared/cli-calls/antigravity'
import { codexProbeValues } from '../../../shared/cli-calls/codex'
import { composeCall } from '../../../shared/cli-calls/compose'
import { launchEnvironment } from '../../../shared/cli-calls/environment'
import type { ProgramProvider } from '../../../shared/cli-calls/overrides'
import type { AgentPrograms } from '../../ports/agent-cli'
import type { HostPlatform, PlatformId } from '../../ports/host-platform'
import { chosenClaudeLaunch } from '../platform/win32-launch'
import { programLaunch } from './batch-launch'

type ProgramPlatform = Pick<HostPlatform, 'id' | 'shellVariables' | 'locateClaude'>

/** Wo die Installation von Codex unter Windows über npm die `codex.exe` ablegt. */
const CODEX_NPM =
  'npm/node_modules/@openai/codex/node_modules/@openai/codex-win32-x64/vendor/x86_64-pc-windows-msvc/bin'

/** Die Ordner je Anbieter nach dem PATH; vereint aus den früheren zwei Suchen nach `agy` (Gemini und Kontingent). */
function installFolders(provider: 'codex' | 'antigravity', id: PlatformId, home: string): string[] {
  const env = process.env
  if (provider === 'codex') {
    if (id === 'win32') return env['APPDATA'] ? [join(env['APPDATA'], CODEX_NPM)] : []
    return [join(home, '.local', 'bin'), '/opt/homebrew/bin', '/usr/local/bin']
  }
  const own = [join(home, '.gemini', 'antigravity-cli', 'bin'), join(home, '.agy', 'bin')]
  if (id === 'win32') return env['LOCALAPPDATA'] ? [...own, join(env['LOCALAPPDATA'], 'agy', 'bin')] : own
  return [...own, '/opt/homebrew/bin', join(home, '.local', 'bin'), '/usr/local/bin']
}

/** Die Namen je Anbieter; unter Windows die `.exe` vor der Batch-Datei. Codex nur als `codex.exe` (kein Shim). */
function namesOf(provider: 'codex' | 'antigravity', id: PlatformId): string[] {
  if (provider === 'codex') return [id === 'win32' ? 'codex.exe' : 'codex']
  return id === 'win32' ? ['agy.exe', 'agy.cmd'] : ['agy']
}

async function isProgram(file: string, id: PlatformId): Promise<boolean> {
  try {
    await access(file, id === 'win32' ? constants.F_OK : constants.X_OK)
    return (await stat(file)).isFile()
  } catch {
    return false
  }
}

async function pathOf(platform: ProgramPlatform): Promise<string> {
  const fallback = process.env['PATH'] ?? ''
  const found = await platform.shellVariables(['PATH']).catch(() => ({ PATH: fallback }))
  return found.PATH ?? fallback
}

async function search(platform: ProgramPlatform, provider: 'codex' | 'antigravity', home: string) {
  const separator = platform.id === 'win32' ? ';' : ':'
  const fromPath = (await pathOf(platform)).split(separator).map((entry) => entry.trim())
  const install = installFolders(provider, platform.id, home)
  // Codex wie bisher erst im Ordner von npm, `agy` erst im PATH.
  const ordered = provider === 'codex' ? [...install, ...fromPath] : [...fromPath, ...install]
  const folders = [...new Set(ordered)].filter(isAbsolute)
  for (const folder of folders)
    for (const name of namesOf(provider, platform.id)) {
      const file = join(folder, name)
      if (await isProgram(file, platform.id)) return file
    }
  return undefined
}

/** Die Probe `--version` des Anbieters aus dem Katalog. */
function versionProbe(provider: ProgramProvider) {
  if (provider === 'claude') return composeCall('claude.probe', {}, { values: { version: 'present' } })
  if (provider === 'codex') return composeCall('codex.probe', {}, { values: codexProbeValues('version') })
  return composeCall('antigravity.probe', {}, { values: agyProbeValues('version') })
}

/**
 * Eine Batch-Datei von Claude startet ohne `cmd.exe` über ihr Ziel (ADR 0007), die von `agy` über die Shell (Q30,
 * `batch-launch.ts`). Codex startet nur direkt: Seine Wege kennen keine Batch-Datei, ein `codex.cmd` antwortet nicht
 * und ist damit `program-incompatible`.
 */
function launchOf(provider: ProgramProvider, file: string, id: PlatformId, args: readonly string[]) {
  if (provider === 'codex') return { file, args: [...args], windowsVerbatimArguments: false }
  if (provider === 'antigravity' || id !== 'win32') return programLaunch(file, args, id)
  const claude = chosenClaudeLaunch(file, process.env['PATH'] ?? '')
  return claude && programLaunch(claude.file, [...claude.prefixArgs, ...args], id)
}

export function agentPrograms(platform: ProgramPlatform, home: () => string = homedir): AgentPrograms {
  return {
    async find(provider, chosen) {
      if (provider === 'claude') return platform.locateClaude(chosen)
      const file = chosen ?? (await search(platform, provider, home()))
      return file && (await isProgram(file, platform.id)) ? { file } : undefined
    },
    async version(provider, file) {
      const probe = versionProbe(provider)
      const launch = 'reason' in probe ? undefined : launchOf(provider, file, platform.id, probe.args)
      if ('reason' in probe || !launch) return undefined
      try {
        const { stdout } = await promisify(execFile)(launch.file, launch.args, {
          env: launchEnvironment(probe, process.env),
          ...(launch.windowsVerbatimArguments && { windowsVerbatimArguments: true }),
          windowsHide: true,
          timeout: 10_000
        })
        return String(stdout)
      } catch {
        return undefined
      }
    },
    async identity(file) {
      const info = await stat(file).catch(() => undefined)
      return info?.isFile() ? JSON.stringify([file, info.ino, info.size, info.mtimeMs, info.ctimeMs]) : undefined
    }
  }
}
