/** Eine Geräteansicht ändert nur den Vertrag für das gekoppelte Gerät. Kennung, Art und Zulassung bleiben am Tor. */
import { deviceInput } from '../../shared/agent-api/device-inputs'
import type { AgentOperation, OperationCatalog } from '../../shared/agent-api/define-operation'
import type { AnyOperationHandler } from './operation-handler'

export interface DeviceView {
  operation: AgentOperation
  handler: AnyOperationHandler
}

const extensionView = Symbol('device-extension-view')
type Resolve = (id: string) => DeviceView | undefined
type Kernel = Readonly<Record<string, AnyOperationHandler | undefined>> & { [extensionView]?: Resolve }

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
