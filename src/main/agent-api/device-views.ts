/** Eine Geräteansicht ändert nur den Vertrag für das gekoppelte Gerät. Kennung, Art und Zulassung bleiben am Tor. */
import { deviceInput } from '../../shared/agent-api/device-inputs'
import type { AgentOperation, OperationCatalog } from '../../shared/agent-api/define-operation'
import type { AnyOperationHandler, OperationHandlers } from './operation-handler'

export interface DeviceView {
  operation: AgentOperation
  handler: AnyOperationHandler
}

const extensionView = Symbol('Geräteansicht einer laufenden Erweiterung')
type Resolve = (id: string) => DeviceView | undefined
type Kernel = Readonly<Record<string, AnyOperationHandler | undefined>> & { [extensionView]?: Resolve }

/** Nur an eine vorhandene Operation gleicher Art hängen. Keine zusätzliche Kennung im Katalog. */
export function withViews<C extends OperationCatalog, D extends OperationCatalog>(
  handlers: OperationHandlers<C>,
  operations: D,
  views: OperationHandlers<D>,
  resolve?: Resolve
): OperationHandlers<C> {
  const originals: Readonly<Record<string, AnyOperationHandler | undefined>> = handlers
  const adapted: Readonly<Record<string, AnyOperationHandler | undefined>> = views
  for (const operation of operations) {
    const original = originals[operation.id]
    const handler = adapted[operation.id]
    if (!original || !handler || 'run' in original !== 'run' in handler) throw new Error(operation.id)
    original.device = { operation, handler }
  }
  if (resolve) Object.assign(handlers, { [extensionView]: resolve })
  return handlers
}

export function deviceHandler(kernel: Kernel, id: string, handler: AnyOperationHandler | undefined, device: boolean) {
  if (!device || handler?.device === true) return handler
  return handler && (handler.device?.handler ?? kernel[extensionView]?.(id)?.handler)
}

export function deviceCatalog(operations: OperationCatalog, kernel: Kernel): OperationCatalog {
  return operations.map((operation) => {
    const view = kernel[operation.id]?.device ?? kernel[extensionView]?.(operation.id)
    const selected = view && view !== true ? view.operation : operation
    const input = deviceInput(operation.id)
    return input ? { ...selected, input } : selected
  })
}
