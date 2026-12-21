import type { AutopilotConfig } from '../../shared/autopilot/config'
import type { AutopilotMemory } from '../../shared/autopilot/watch'
import type { AutopilotRun } from '../../shared/autopilot/runs'

type Failure = { reason: 'storage' } | undefined
export interface AutopilotProfile {
  store: {
    config(root: string): AutopilotConfig
    memory(root: string): AutopilotMemory
    saveConfig(root: string, value: AutopilotConfig): Failure
    saveMemory(root: string, value: AutopilotMemory): Failure
  }
  runs: {
    runs(root: string): AutopilotRun[]
    update(root: string, change: (runs: readonly AutopilotRun[]) => readonly AutopilotRun[]): Failure
  }
}
