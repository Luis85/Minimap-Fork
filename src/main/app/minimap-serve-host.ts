/**
 * `minimap serve` am laufenden Prozess der CLI (agenten-zugriff/32): das Programm der App neben ihr, die Tür des
 * Profils, stdout, stderr und die Signale. Der Prozesstest gibt Programm und Datei der Tür eines eigenen Profils; für
 * Nutzer gibt es dafür keinen Schalter.
 *
 * Rückfragen gibt es nur, wenn Eingabe und Ausgabe an einem Terminal hängen, und wie bei `minimap token` nicht mit einem
 * Token je Session in der Umgebung (agenten-zugriff/46, E13).
 */
import { agentDoorClient, defaultDoorFile } from '../adapters/agent-api-door/client'
import { appProgramBeside, coreLauncher } from '../adapters/core-launcher'
import { eventTail } from '../adapters/event-journal/tail'
import { logTail } from '../adapters/log-tail'
import { platform } from '../adapters/platform'
import { terminalInput } from '../adapters/terminal-input'
import { terminalMode } from '../adapters/terminal-mode'
import { terminalScreen } from '../adapters/terminal-screen'
import type { MinimapCliRun } from './minimap-cli'
import type { ServeParts } from './minimap-serve'
import { terminalRefusal } from './own-command'

interface ServeHost {
  env: MinimapCliRun['env']
  program?: Parameters<typeof coreLauncher>[0]['program']
  doorFile?: string
}

/** Die wirksame Kennung entscheidet. Kein Schalter der Umgebung kann root freigeben. */
export const linuxRoot = (system: string, uid: number | undefined): boolean => system === 'linux' && uid === 0

/** Der Dienstverwalter nennt die PID des gestarteten Programms. Ein Terminal vererbt eine fremde PID. */
export function systemService(system: string, pid: number, env: ServeHost['env']): boolean {
  return system === 'linux' && env['SYSTEMD_EXEC_PID'] === String(pid)
}

export function hostServe({ env, program, doorFile }: ServeHost): ServeParts {
  const interactive = process.stdin.isTTY && process.stdout.isTTY
  const answers = !terminalRefusal({ env, interactive })
  const mode = terminalMode(process.stdin, process)
  return {
    service: systemService(platform.id, process.pid, env),
    linuxRoot: linuxRoot(platform.id, process.geteuid?.()),
    input: answers ? terminalInput(process.stdin, platform.id, mode) : undefined,
    // `dumb` kann nur Zeilen, etwa ein Terminal im Editor: Dort bleiben die getippten Befehle.
    screen:
      answers && env['TERM'] !== 'dumb' ? terminalScreen(process.stdin, process.stdout, process, mode) : undefined,
    logTail: logTail(),
    eventTail: eventTail(),
    launcher: coreLauncher({
      system: platform.id,
      env,
      program: program ?? (() => appProgramBeside(process.execPath, platform.id))
    }),
    door: agentDoorClient({ file: doorFile ?? defaultDoorFile(platform.id, env) }),
    signals: process,
    say: { out: (text) => void process.stdout.write(text), error: (text) => void process.stderr.write(text) }
  }
}
