import { expect, it } from 'vitest'
import { createSlots } from '@src/main/adapters/azure-cli/slots'

it('lässt höchstens zwei Vorgänge zugleich laufen, die übrigen in ihrer Folge (azure-devops/02)', async () => {
  const slot = createSlots(2)
  const started: number[] = []
  const ends: (() => void)[] = []
  const work = [0, 1, 2, 3].map((index) =>
    slot(async () => {
      started.push(index)
      await new Promise<void>((resolve) => (ends[index] = resolve))
      return index
    })
  )
  await Promise.resolve()
  expect(started).toEqual([0, 1])
  ends[1]?.()
  await expect(work[1]).resolves.toBe(1)
  await Promise.resolve()
  expect(started).toEqual([0, 1, 2])
  ends[0]?.()
  await work[0]
  await Promise.resolve()
  ends[2]?.()
  ends[3]?.()
  expect(await Promise.all(work)).toEqual([0, 1, 2, 3])
})

it('gibt den Platz auch nach einem Fehler frei', async () => {
  const slot = createSlots(1)
  await expect(slot(() => Promise.reject(new Error('x')))).rejects.toThrow('x')
  await expect(slot(async () => 'weiter')).resolves.toBe('weiter')
})
