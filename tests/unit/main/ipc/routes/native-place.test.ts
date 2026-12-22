import { it, expect, vi } from 'vitest'
import { native } from '@src/shared/contract/native'
import { setup } from './native-harness'

function reader() {
  return {
    facts: vi.fn().mockResolvedValue({
      repository: { name: 'a/b', url: 'https://github.com/a/b' },
      memory: true
    }),
    openMemory: vi.fn().mockResolvedValue(true)
  }
}

it('liest den Ort einer Session im Arbeitsordner, auch für ein beobachtendes Fenster', async () => {
  const place = reader()
  const { call, a, b, other } = setup(
    'complete',
    undefined,
    undefined,
    undefined,
    undefined,
    undefined,
    undefined,
    undefined,
    undefined,
    place
  )
  const result = await call(native.open, { providerId: 'claude', folder: 'root' }, a)
  if ('reason' in result) throw Error(result.reason)
  const id = result.value.snapshot.sessionId
  await call(native.snapshot, id, a)
  expect(await call(native.place, id, other)).toEqual({ reason: 'missing' })
  expect(await call(native.place, id, b)).toEqual({
    value: { repository: { name: 'a/b', url: 'https://github.com/a/b' }, memory: true }
  })
  expect(place.facts).toHaveBeenCalledWith('claude', '/root')
  expect(await call(native.openMemory, id, a)).toEqual({ value: true })
  place.openMemory.mockResolvedValueOnce(false)
  expect(await call(native.openMemory, id, a)).toEqual({ reason: 'unavailable' })
  place.facts.mockRejectedValueOnce(Error('geheim'))
  expect(await call(native.place, id, a)).toEqual({ reason: 'unavailable' })
})

it('ohne Leser: nicht unterstützt', async () => {
  const { call, a } = setup('complete')
  const result = await call(native.open, { providerId: 'claude', folder: 'root' }, a)
  if ('reason' in result) throw Error(result.reason)
  expect(await call(native.place, result.value.snapshot.sessionId, a)).toEqual({ reason: 'unsupported' })
  expect(await call(native.openMemory, result.value.snapshot.sessionId, a)).toEqual({ reason: 'unsupported' })
})
