// Starttest der gebauten App unter Linux und macOS (technik/44, 45).
import { execFileSync, spawn } from 'node:child_process'
import { once } from 'node:events'
import { existsSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createInterface } from 'node:readline'
import { until } from './devtools.mjs'
import { fuseProblems } from './fuses.mjs'
import { attachAndClose, fail, finish, unixSmokeProfile } from './smoke.mjs'

export function macSmokeProfile(work, breakTerminal) {
  const { bin, project, profile, env } = unixSmokeProfile(work, breakTerminal)
  // /etc/zprofile setzt über path_helper Systempfade vor das nachgebaute claude.
  writeFileSync(join(env.ZDOTDIR, '.zshenv'), 'unsetopt GLOBAL_RCS\n')
  return {
    project,
    profile,
    env: {
      ...env,
      CFFIXED_USER_HOME: env.HOME,
      TMPDIR: work,
      SHELL: '/bin/zsh',
      PATH: `${bin}:/usr/bin:/bin:/usr/sbin:/sbin`
    }
  }
}

function linuxSmokeProfile(work, breakTerminal) {
  const { bin, project, profile, env: isolated } = unixSmokeProfile(work, breakTerminal)
  const env = { ...process.env, PATH: `${bin}:${process.env.PATH}`, ...isolated }
  for (const name of [
    'ELECTRON_RUN_AS_NODE',
    'TERM_PROGRAM',
    'CLAUDECODE',
    'CLAUDE_CODE_ENTRYPOINT',
    'XDG_CONFIG_HOME'
  ])
    delete env[name]
  return { project, profile, env }
}

/**
 * Die App läuft in einer eigenen Prozessgruppe. Die PTY startet das nachgebaute
 * claude in einer neuen Gruppe. Den Pfad zur App allein nutzen auch andere Läufe.
 */
export function unixProcesses(output, group, work) {
  const found = []
  for (const line of output.split('\n')) {
    const match = /^\s*(\d+)\s+(\d+)\s+(.+)$/.exec(line)
    if (!match) continue
    const command = match[3] ?? ''
    if (
      Number(match[2]) === group ||
      command.includes(` ${work}/bin/claude `) ||
      command.includes(`--user-data-dir=${work}/`)
    ) {
      found.push({ pid: Number(match[1]), name: command.split(' ')[0] })
    }
  }
  return found
}

function leftover(group, work) {
  const output = execFileSync('/bin/ps', ['-axww', '-o', 'pid=', '-o', 'pgid=', '-o', 'command='], {
    encoding: 'utf8',
    maxBuffer: 16 * 1024 * 1024,
    timeout: 5000
  })
  return unixProcesses(output, group, work)
}

/** macOS behält die App ohne Fenster im Dock. Nur diese PID zum Beenden auffordern. */
function quitMac(app) {
  if (app.exitCode !== null || app.signalCode !== null) return new Error('Das Paket endete vor dem Beenden über macOS.')
  try {
    execFileSync(
      '/usr/bin/osascript',
      [
        '-l',
        'JavaScript',
        '-e',
        `ObjC.import('AppKit'); $.NSRunningApplication.runningApplicationWithProcessIdentifier(${app.pid}).terminate`
      ],
      { timeout: 5000 }
    )
  } catch {
    return new Error('macOS konnte die App nicht zum Beenden auffordern.')
  }
  return undefined
}

/** Nur der gestartete Prozess kennt seinen Port. Ein fester könnte zu einer anderen App gehören. */
async function exercise(app, project) {
  let port
  createInterface({ input: app.stderr }).on('line', (line) => {
    const match = /^DevTools listening on ws:\/\/127\.0\.0\.1:(\d+)\//.exec(line)
    if (match) port = Number(match[1])
  })
  await until(() => port || app.exitCode !== null || app.signalCode !== null, Boolean, 30_000)
  if (!port) return new Error('Das Paket hat keinen DevTools-Port gemeldet.')
  const failure = await attachAndClose(port, project)
  const quitFailure = process.platform === 'darwin' ? quitMac(app) : undefined
  return failure ?? quitFailure
}

export async function runUnixSmoke(program, breakTerminal, platform) {
  const mac = platform === 'darwin'
  if (!existsSync(program)) fail(`${program} fehlt. Erst „npm run build:${mac ? 'mac' : 'linux'}“.`)
  if (platform !== process.platform) fail(`Der Starttest braucht ${mac ? 'macOS' : 'Linux'}.`)
  const problems = fuseProblems(program)
  if (problems.length) fail(problems.join('; '))

  const work = realpathSync(mkdtempSync(join(tmpdir(), 'minimap-smoke-')))
  let app
  try {
    const prepare = mac ? macSmokeProfile : linuxSmokeProfile
    const { env, profile, project } = prepare(work, breakTerminal)
    // Ohne WebGL steht die Terminalzeile im DOM. Allein --disable-webgl reichte unter Linux nicht.
    app = spawn(
      program,
      [`--user-data-dir=${profile}`, '--remote-debugging-port=0', '--disable-gpu', '--disable-software-rasterizer'],
      { env, cwd: work, detached: true, stdio: ['ignore', 'ignore', 'pipe'] }
    )
    await once(app, 'spawn')
    const group = app.pid
    const failure = await exercise(app, project)
    await finish({ app, leftover: () => leftover(group, work), work, failure, signal: 'SIGKILL', settle: 500 })
  } finally {
    // Bei Fehlern vor dem regulären Aufräumen, etwa bei fehlendem Ausführrecht.
    if (app?.exitCode === null && app.signalCode === null) app.kill('SIGKILL')
    rmSync(work, { recursive: true, force: true })
  }
}
