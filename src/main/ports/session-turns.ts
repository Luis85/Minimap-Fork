import type { InferOutput } from 'valibot'
import type { AbsolutePath, EntryPath, SessionId } from '../../shared/brands'
import type { conversation, NativeDraft } from '../../shared/contract/native'
import type { NativeEvent, NativeSnapshot } from '../../shared/sessions/native-session'
import type {
  NativeAnswer,
  NativeCapabilities,
  NativeInterrupt,
  NativeSteer
} from '../../shared/sessions/native-provider'
import type { NativeAgentProvider, NativeReply } from './native-agent-provider'
import type { Disposable } from './disposable'
import type { EnvironmentFiles } from './environment-files'

type Conversation = InferOutput<typeof conversation>
type Provider = NativeSnapshot['providerId']
export interface WindowTurn {
  draft: NativeDraft
  run(signal: AbortSignal): Promise<NativeReply<Conversation>>
  reply?: NativeReply<Conversation>
}

interface TurnSession {
  readonly snapshot: NativeSnapshot
  steer(input: NativeSteer): Promise<NativeReply<true>>
  interrupt(input: NativeInterrupt, by: string): Promise<NativeReply<true>>
  answer(input: NativeAnswer, allowed: () => boolean): Promise<NativeReply<true>>
  replay(after: number): Conversation | { events: NativeEvent[] }
  subscribe(listener: (event: NativeEvent) => void, reset?: (state: NativeSnapshot) => void): Disposable
}

/** Nur die Befehle und Leserechte, die der Katalog am Session-Kern benötigt. */
export interface SessionTurns {
  overview: { list(root: AbsolutePath): unknown }
  find(root: AbsolutePath, id: SessionId): NativeReply<TurnSession>
  providerFor(id: Provider): NativeAgentProvider | undefined
  permittedOptions(root: AbsolutePath, id: Provider, caps: NativeCapabilities): NativeCapabilities
  availableDecisions(
    state: NativeSnapshot,
    pending: Extract<NativeSnapshot, { phase: 'active' }>['pending'][number]
  ): NativeAnswer['decision'][]
  fileContent(
    cwd: AbsolutePath,
    files: Pick<EnvironmentFiles, 'readText'> | undefined,
    ref: { kind: 'file'; entry: EntryPath }
  ): Promise<NativeReply<string>>
  sendTurn(
    root: AbsolutePath,
    draft: NativeDraft,
    options: { current(): boolean; by: string; attended: boolean; checkReferences(): Promise<boolean> }
  ): Promise<NativeReply<Conversation>>
}
