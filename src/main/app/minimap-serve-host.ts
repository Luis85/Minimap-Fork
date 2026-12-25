/**
 * `minimap serve` am laufenden Prozess der CLI (agenten-zugriff/32): das Programm der App neben ihr, die Tür des
 * Profils, stdout, stderr und die Signale. Der Prozesstest gibt Programm und Datei der Tür eines eigenen Profils; für
 * Nutzer gibt es dafür keinen Schalter.
 */
import { agentDoorClient, defaultDoorFile } from '../adapters/agent-api-door/client'
import { appProgramBeside, coreLauncher } from '../adapters/core-launcher'
import { platform } from '../adapters/platform'
import type { MinimapCliRun } from './minimap-cli'
import type { ServeParts } from './minimap-serve'

interface ServeHost {
  env: MinimapCliRun['env']
  program?: Parameters<typeof coreLauncher>[0]['program']
  doorFile?: string
}

export function hostServe({ env, program, doorFile }: ServeHost): ServeParts {
  return {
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
