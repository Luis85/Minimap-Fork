import type * as v from 'valibot'
import type { AbsolutePath } from '../../shared/brands'
import type { terminalCatalogue, TerminalOptions } from '../../shared/sessions/provider-offer'
import type { AgentSessions, AgentTurns, TerminalCommand } from './agent-provider'
import type { NativeAgentProvider, NativeReply } from './native-agent-provider'

type Catalogue = v.InferOutput<typeof terminalCatalogue>
type Terminal = {
  availability(): Promise<NativeReply<Catalogue> | { reason: 'checking' }>
} & (
  | { strategy: 'background'; jobs: AgentSessions }
  | { strategy: 'direct'; launch(cwd: AbsolutePath, options: TerminalOptions): Promise<NativeReply<TerminalCommand>> }
)

export interface ProviderInstance {
  readonly instanceId: string
  readonly terminal?: Terminal
  readonly native?: NativeAgentProvider
  readonly turns?: AgentTurns | undefined
}
