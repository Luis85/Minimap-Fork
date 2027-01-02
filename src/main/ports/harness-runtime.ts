/** Ein Turn mit der Session-Kennung und dem Werkzeugzugang des gebundenen Adapters. */
import type { NativeAgentProvider } from './native-agent-provider'
import type { NativeEvent, NativeSnapshot } from '../../shared/sessions/native-session'
import type { Disposable } from './disposable'

export interface HarnessRuntime extends Disposable {
  resume(state: Extract<NativeSnapshot, { phase: 'active' }>): void
  start: NativeAgentProvider['start']
  interrupt: NativeAgentProvider['interrupt']
  connection: NativeAgentProvider['connection']
  capabilities: NativeAgentProvider['capabilities']
  /** Nur die vom Session-Kern bestätigten Übergänge beenden die Überwachung. */
  changed(state: NativeSnapshot, event?: NativeEvent): void
}
