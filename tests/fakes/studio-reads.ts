/** Die Studiorouten am echten Tor des Fensters. */
import { vi } from 'vitest'
import { jsonStudio } from '@src/main/adapters/app-data/studio-profile'
import { createAgentApiGate } from '@src/main/agent-api'
import { studioStreams, createStudioReads } from '@src/main/ipc/plugins/design-studio/read-streams'
import { studioCallOperations, studioStreamOperations } from '@src/shared/plugins/design-studio/operations'
import { memoryAppData } from './app-data'
import { testStudioCalls } from './studio-calls'

type CallParts = Parameters<typeof testStudioCalls>[0]
type StreamParts = Parameters<typeof studioStreams>[0]
type Parts = Pick<CallParts, 'files' | 'scopeOf'> &
  Partial<Pick<CallParts, 'sessionsOf'> & Pick<StreamParts, 'studioProfile'>> &
  Pick<StreamParts, 'watcher'>

export function studioReadGate({
  files,
  watcher,
  scopeOf,
  studioProfile = jsonStudio(memoryAppData().appData),
  sessionsOf = async () => []
}: Parts) {
  const reads = createStudioReads()
  const gate = createAgentApiGate({
    operations: [...studioStreamOperations, ...studioCallOperations] as const,
    handlers: {
      ...studioStreams({
        files,
        watcher,
        studioProfile,
        list: { environmentSessions: sessionsOf },
        reads,
        log: { error: vi.fn() }
      }),
      ...testStudioCalls({ files, studioProfile, sessionsOf, scopeOf })
    },
    access: { check: vi.fn(), peek: vi.fn(), onChange: () => ({ dispose() {} }) }
  }).forWindow
  return { gate, reads }
}
