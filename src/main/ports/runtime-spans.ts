/** Messzugang der Quellen. Von der Ablage und vom jeweiligen Leser wissen sie nichts. */
import type { AbsolutePath } from '../../shared/brands'
import type { RuntimeFailure, RuntimeSpan } from '../../shared/costs/runtime-spans'

type Metadata = Pick<RuntimeSpan, 'kind'> & {
  operation?: string | undefined
  apiVersion?: string | undefined
  provider?: string | undefined
  providerVersion?: string | undefined
  sessionId?: string | undefined
  runId?: string | undefined
  parentId?: string | undefined
}
export interface OpenRuntimeSpan {
  readonly id: string
  finish(failure?: RuntimeFailure): void
}
export interface RuntimeSpans {
  start(environment: AbsolutePath, metadata: Metadata): OpenRuntimeSpan
}
