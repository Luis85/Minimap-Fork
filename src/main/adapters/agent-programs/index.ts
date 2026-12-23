/**
 * Der Port `AgentPrograms` (cli-aufrufe/07, ADR 0045): die eine automatische Suche je Anbieter und die Probe
 * `--version` aus dem Katalog. Claude sucht die Plattform (Login-Shell unter macOS und Linux, ADR 0007; `claude.exe`
 * vor `.cmd` unter Windows). Codex und `agy` liegen im PATH der Benutzerumgebung (unter macOS und Linux der der
 * Login-Shell) und in den Ordnern, in die ihre Installation sie legt; ein relativer Eintrag im PATH zählt nie, der
 * Arbeitsordner kann zu einem fremden Projekt gehören.
 *
 * Die Proben laufen, wie die Wege ihres Anbieters starten (cli-aufrufe/49): Claude über `printClaude` der Plattform mit
 * gefilterter Umgebung, Codex in Minimaps Profil statt in dem des Nutzers, `agy` mit der Grundumgebung der
 * Plattform (cli-aufrufe/52), unter macOS und Linux der der Login-Shell.
 */
import { execFile } from 'node:child_process'
import { constants } from 'node:fs'
import { access, mkdir, stat } from 'node:fs/promises'
import { homedir } from 'node:os'
import { isAbsolute, join } from 'node:path'
import { promisify } from 'node:util'
import { agyProbeValues } from '../../../shared/cli-calls/antigravity'
import { codexProbeValues } from '../../../shared/cli-calls/codex'
import { launchEnvironment } from '../../../shared/cli-calls/environment'
import type { ProgramProvider } from '../../../shared/cli-calls/overrides'
import { composeProbe } from '../../../shared/cli-calls/probe'
import type { CallValues, PathOverrides } from '../../../shared/cli-calls/types'
import type { AgentPrograms } from '../../ports/agent-cli'
import type { HostPlatform, PlatformId } from '../../ports/host-platform'
import { programLaunch } from './batch-launch'

type ProgramPlatform = Pick<HostPlatform, 'id' | 'shellVariables' | 'locateClaude' | 'printClaude' | 'agentEnvironment'>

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

/**
 * Die Proben `--version` und `--help` des Anbieters aus dem Katalog mit den gespeicherten Abweichungen ihres Wegs
 * (Vorschau = Start; bei Claude auch `safe-mode`, Q29). Die Hilfe von Codex ist die seines Unterbefehls: `codex --help`
 * für das Terminal, sonst `codex app-server --help` (Q14).
 */
type Probe = ReturnType<typeof composeProbe>
const versionValues = (provider: ProgramProvider): CallValues => {
  if (provider === 'claude') return { version: 'present' }
  return provider === 'codex' ? codexProbeValues('version') : agyProbeValues('version')
}
const helpValues = (provider: ProgramProvider, path: string): CallValues => {
  if (provider === 'claude') return { help: 'present' }
  if (provider === 'antigravity') return agyProbeValues('help')
  return codexProbeValues(path === 'codex.terminal' ? 'terminal-help' : 'chat-help')
}

/**
 * Eine Batch-Datei von Claude und `agy` startet ohne `cmd.exe` über ihr Ziel (ADR 0007, Q30, `batch-launch.ts`); ohne
 * lesbares Ziel antwortet sie nicht und ist `program-incompatible`. Codex startet nur direkt: Seine Wege kennen keine
 * Batch-Datei, auch ein `codex.cmd` antwortet nicht.
 */
function launchOf(provider: ProgramProvider, file: string, id: PlatformId, args: readonly string[]) {
  if (provider === 'codex') return { file, args: [...args] }
  return programLaunch(file, args, id)
}

const PROBE_TIMEOUT_MS = 10_000
const OUTPUT_LIMIT = 131072

/** Eine Probe von Claude über die Plattform, mit genau dieser Datei; `undefined`, wenn sie nicht durchlief. */
async function runClaudeProbe(platform: ProgramPlatform, file: string, probe: Probe): Promise<string | undefined> {
  if ('reason' in probe || !platform.printClaude) return undefined
  let text = ''
  const result = await platform.printClaude(
    probe.args,
    {
      ...(Object.keys(probe.env).length && { env: probe.env }),
      program: file,
      stdin: probe.stdin,
      deadline: Date.now() + PROBE_TIMEOUT_MS,
      signal: AbortSignal.timeout(PROBE_TIMEOUT_MS)
    },
    (part) => {
      if (text.length <= OUTPUT_LIMIT) text += part.slice(0, OUTPUT_LIMIT + 1)
    }
  )
  return 'reason' in result || result.exitCode !== 0 || text.length > OUTPUT_LIMIT ? undefined : text
}

/** Eine Probe von Codex oder `agy`; `undefined`, wenn sie sich nicht zusammensetzen lässt oder nicht durchlief. */
async function runProbe(
  provider: ProgramProvider,
  file: string,
  probe: Probe,
  { id, agentEnvironment }: Pick<ProgramPlatform, 'id' | 'agentEnvironment'>,
  cwd: string | undefined
): Promise<string | undefined> {
  const launch = 'reason' in probe ? undefined : launchOf(provider, file, id, probe.args)
  if ('reason' in probe || !launch) return undefined
  try {
    if (cwd !== undefined) await mkdir(cwd, { recursive: true })
    const { stdout } = await promisify(execFile)(launch.file, launch.args, {
      env: launchEnvironment(probe, await agentEnvironment(false)),
      ...(cwd !== undefined && { cwd }),
      windowsHide: true,
      timeout: PROBE_TIMEOUT_MS
    })
    return String(stdout)
  } catch {
    return undefined
  }
}

export function agentPrograms(
  platform: ProgramPlatform,
  home: () => string = homedir,
  /** Minimaps Profil von Codex: `CODEX_HOME` und Ordner seiner Proben, ohne Anmeldung. */
  codexProfile?: string
): AgentPrograms {
  function run(provider: ProgramProvider, file: string, values: CallValues, overrides: PathOverrides = {}) {
    const profile = provider === 'codex' ? codexProfile : undefined
    const env = profile === undefined ? undefined : { CODEX_HOME: profile, ACCESS_TOKEN: '' }
    const probe = composeProbe(provider, values, overrides, env)
    return provider === 'claude'
      ? runClaudeProbe(platform, file, probe)
      : runProbe(provider, file, probe, platform, profile)
  }
  return {
    async find(provider, given) {
      if (provider === 'claude') return platform.locateClaude(given)
      const file = await search(platform, provider, home())
      return file ? { file } : undefined
    },
    version: (provider, file, overrides) => run(provider, file, versionValues(provider), overrides),
    help: (provider, file, path, overrides) => run(provider, file, helpValues(provider, path), overrides),
    async identity(file) {
      const info = await stat(file).catch(() => undefined)
      return info?.isFile() ? JSON.stringify([file, info.ino, info.size, info.mtimeMs, info.ctimeMs]) : undefined
    }
  }
}
