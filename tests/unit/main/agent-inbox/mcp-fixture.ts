import type { InboxCoordinator } from '@src/main/agent-inbox'
import type { AbsolutePath } from '@src/shared/brands'
import { isRecord } from '@src/shared/util/as-object'

export function field(data: unknown, key: string): unknown {
  if (!isRecord(data)) throw new Error('Objekt erwartet: ' + JSON.stringify(data))
  return data[key]
}
export function value(data: unknown) {
  const result = field(data, 'value')
  if (result === undefined) throw new Error('Ergebnis erwartet: ' + JSON.stringify(data))
  return result
}
export function first(data: unknown) {
  const items = field(value(data), 'items')
  if (!Array.isArray(items)) throw new Error('Liste erwartet')
  return items[0]
}

export async function humanAssignment(coordinator: InboxCoordinator, root: AbsolutePath, actor: string) {
  const binding = await coordinator.resolve(root)
  if ('reason' in binding) throw new Error(binding.reason)
  const receipt = await coordinator.publish(
    root,
    {
      actor: 'human:owner',
      inboxId: binding.value.id,
      to: [actor],
      body: 'Prüfen',
      kind: 'assignment',
      idempotencyKey: 'test',
      expectsResponse: true,
      references: []
    },
    async () => true
  )
  return receipt
}

export function barrier() {
  let release = () => {}
  const reached = new Promise<void>((resolve) => {
    release = resolve
  })
  return { reached, release }
}
