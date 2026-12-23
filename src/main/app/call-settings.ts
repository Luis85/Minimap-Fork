/** Programmsuche und Abweichungen der CLI-Aufrufe im Zusammenbau (cli-aufrufe/07, 08). */
import type { StoredOverrides } from '../../shared/cli-calls/types'
import { createCliCallOverrides, createProgramLookup } from '../cli-calls'
import type { AgentPrograms } from '../ports/agent-cli'
import type { CallFiles } from '../ports/call-files'
import type { Logger } from '../ports/logger'
import { legacySafeMode } from './provider-registry'

export function callSettings(
  files: CallFiles,
  agentPrograms: AgentPrograms,
  { log, stored }: { log: Logger; stored: StoredOverrides },
  settings: Parameters<typeof legacySafeMode>[0]
) {
  return {
    programs: createProgramLookup({ files, programs: agentPrograms, log, stored }),
    callOverrides: createCliCallOverrides({ file: files.cliCalls, log, legacySafeMode: legacySafeMode(settings) })
  }
}
