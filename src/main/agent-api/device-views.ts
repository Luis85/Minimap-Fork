/** Eine Geräteansicht ändert nur den Vertrag für das gekoppelte Gerät. Kennung, Art und Zulassung bleiben am Tor. */
import { pullView } from './device-pulls'
import type { AgentOperation, OperationCatalog } from '../../shared/agent-api/define-operation'
import type { AnyOperationHandler, OperationHandlers } from './operation-handler'

export interface DeviceView {
  operation: AgentOperation
  handler: AnyOperationHandler
}

/** Nur an eine vorhandene Operation gleicher Art hängen. Keine zusätzliche Kennung im Katalog. */
export function withViews<C extends OperationCatalog, D extends OperationCatalog>(
  handlers: OperationHandlers<C>,
  operations: D,
  views: OperationHandlers<D>
): OperationHandlers<C> {
  const originals: Readonly<Record<string, AnyOperationHandler | undefined>> = handlers
  const adapted: Readonly<Record<string, AnyOperationHandler | undefined>> = views
  for (const operation of operations) {
    const original = originals[operation.id]
    const handler = adapted[operation.id]
    if (!original || !handler || 'run' in original !== 'run' in handler) throw new Error(operation.id)
    original.device = { operation, handler }
  }
  return handlers
}

export function deviceHandler(id: string, handler: AnyOperationHandler | undefined, device: boolean) {
  if (!device || handler?.device === true) return handler
  return handler && (handler.device?.handler ?? pullView(id)?.handler)
}

export function deviceCatalog(
  operations: OperationCatalog,
  kernel: Readonly<Record<string, AnyOperationHandler | undefined>>
): OperationCatalog {
  return operations.map((operation) => {
    const view = kernel[operation.id]?.device ?? pullView(operation.id)
    return view && view !== true ? view.operation : operation
  })
}
