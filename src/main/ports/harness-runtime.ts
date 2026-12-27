/** Ein Turn mit der Session-Kennung und dem Werkzeugzugang des gebundenen Adapters. */
import type { NativeAgentProvider } from './native-agent-provider'
import type { NativeSnapshot } from '../../shared/sessions/native-session'
import type { Disposable } from './disposable'

export interface HarnessRuntime extends Disposable {
  resume(state: Extract<NativeSnapshot, { phase: 'active' }>, timeMs?: number, submittedAt?: number): void
  timedOut(run: string): boolean
  start(input: Parameters<NativeAgentProvider['start']>[0], timeMs?: number): ReturnType<NativeAgentProvider['start']>
  interrupt: NativeAgentProvider['interrupt']
  connection: NativeAgentProvider['connection']
  capabilities: NativeAgentProvider['capabilities']
  /** Nur die vom Session-Kern bestätigten Übergänge beenden die Überwachung. */
  changed(state: NativeSnapshot): void
}
