import { expect, it, vi } from 'vitest'
import { publishContextChanges } from '@src/main/app/work-context-events'
import type { ContextChange } from '@src/main/work-contexts/changes'
import { sessionIdFrom } from '@src/shared/brands'

const id = '7d0f3c52-9a41-4b6e-8c1d-52e6f0a9b314'
const session = sessionIdFrom('5f0c8e2a-3b1d-4c7e-9a64-2d8f1b7e0c93')

it.each<[Partial<ContextChange>, string, object]>([
  [{}, 'work-context.changed', {}],
  [{ session }, 'work-context.changed', { sessionId: session }],
  [{ kind: 'access-revoked' }, 'work-context.access-revoked', {}]
])('meldet %j als %s, nur mit Kennungen', (change, name, more) => {
  const publish = vi.fn()
  const dispose = vi.fn()
  let tell: (change: ContextChange) => void = () => {}
  const onChanged = (listener: typeof tell) => ((tell = listener), { dispose })
  const listening = publishContextChanges({ onChanged }, { publish })
  tell({ kind: 'content', environment: '/projekt', id, ...change })
  tell({ kind: 'content', environment: '/projekt', id: 'keine Kennung' })
  expect(publish.mock.calls).toEqual([[name, { environment: '/projekt', context: id, ...more }]])
  listening.dispose()
  expect(dispose).toHaveBeenCalled()
})
