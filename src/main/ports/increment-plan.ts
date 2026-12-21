import type { AbsolutePath } from '../../shared/brands'
import type { PrBinding } from '../../shared/autopilot/pull-request'
import type { Ticket } from '../../shared/workflow/model'

export interface IncrementPlan {
  managed: Set<string>
  ready: Map<string, { binding: PrBinding; link(session: string): Promise<boolean> }>
}
export type IncrementReader = (
  root: AbsolutePath,
  tickets: readonly Pick<Ticket, 'path' | 'hash'>[]
) => Promise<IncrementPlan | undefined>
