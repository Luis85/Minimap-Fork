import { expect, it, vi } from 'vitest'
import { absolutePath } from '@src/shared/brands'
import { setup } from './native-session-setup'

const root = absolutePath('/a')

it('prüft vor jedem nativen Stopp die Zustimmung und zählt den schon begonnenen Stopp', async () => {
  const { registry, sessionId, item, draft, send } = await setup()
  await send()
  const opened = await registry.open(root)
  if ('reason' in opened) throw Error(opened.reason)
  const secondId = opened.value.snapshot.sessionId
  const next = registry.find(root, secondId)
  if ('reason' in next) throw Error(next.reason)
  await next.value.start({ ...draft, sessionId: secondId })
  expect(registry.runningCount()).toBe(2)

  let valid = true
  const stop = item.stop
  vi.spyOn(item, 'stop').mockImplementationOnce(() => {
    valid = false
    return stop()
  })
  const outcome = vi.fn()
  await registry.stop(undefined, () => valid, outcome)
  expect(outcome).toHaveBeenCalledExactlyOnceWith(sessionId, 'stopped')
  expect(next.value.running()).toBe(true)
  await registry.stop(root, () => true, outcome)
  expect(outcome).toHaveBeenCalledTimes(2)
  expect(outcome).toHaveBeenLastCalledWith(secondId, 'stopped')
})

it('meldet einen geworfenen Stoppfehler nur für eine laufende Session im gewählten Ordner', async () => {
  const { registry, item, sessionId, send } = await setup()
  const outcome = vi.fn()
  await registry.stop(root, () => true, outcome)
  await send()
  vi.spyOn(item, 'stop').mockRejectedValueOnce(new Error('Stopp fehlgeschlagen'))
  await registry.stop(absolutePath('/anders'), () => true, outcome)
  expect(outcome).not.toHaveBeenCalled()
  await registry.stop(root, () => true, outcome)
  expect(outcome).toHaveBeenCalledExactlyOnceWith(sessionId, 'failed')
  expect(item.running()).toBe(true)
})
