/** Eine Geräteansicht ändert nur den Vertrag für das gekoppelte Gerät. Kennung, Art und Zulassung bleiben am Tor. */
import { deviceInput } from '../../shared/agent-api/device-inputs'
import type { AgentOperation, OperationCatalog } from '../../shared/agent-api/define-operation'
import type { AnyOperationHandler, OperationHandlers } from './operation-handler'

export interface DeviceView {
  operation: AgentOperation
  handler: AnyOperationHandler
}

const extensionView = Symbol('device-extension-view')
type Resolve = (operation: AgentOperation) => DeviceView | undefined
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

// Je Tor einmal aus genau den beigesteuerten Operationen aufbauen. Ohne Erweiterung keine Ansicht.
export function deviceCatalog(operations: OperationCatalog, kernel: Kernel) {
  const handlers = new Map<string, AnyOperationHandler>()
  const catalog = operations.map((operation) => {
    const original = kernel[operation.id]
    const view = original ? original.device : kernel[extensionView]?.(operation)
    if (view && view !== true) handlers.set(operation.id, view.handler)
    const selected = view && view !== true ? view.operation : operation
    const input = deviceInput(operation.id)
    return input ? { ...selected, input } : selected
  })
  function selectHandler(id: string, handler: AnyOperationHandler | undefined, device: boolean) {
    if (!device || !handler || handler.device === true) return handler
    return handlers.get(id)
  }
  return { operations: catalog, selectHandler }
}
