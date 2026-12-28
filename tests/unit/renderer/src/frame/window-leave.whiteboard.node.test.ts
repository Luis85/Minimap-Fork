/** Laufende Arbeit vom Beginn der Fensterfrage bis zur Antwort festhalten, auch vor der Frage ans Whiteboard. */
import { expect, it, vi } from 'vitest'
import { deferred } from '@tests/support/deferred'
import { createWindowLeave } from '@src/renderer/src/frame/window-leave'

function windowCheck() {
  const answers: boolean[] = []
  const done = deferred<void>()
  const files = deferred<[]>()
  const check = createWindowLeave({
    checks: new Map(),
    answer({ allowed }) {
      answers.push(allowed)
      done.resolve()
    },
    asking: () => undefined,
    files: () => files.promise,
    unsavedFiles: () => [],
    observe: () => () => undefined,
    ended: () => undefined
  })
  return { check, files, answers, done: done.promise }
}

it('hält die Arbeit vor der ersten Frage fest, nur einmal für zwei Anfragen, auch bei später Anmeldung', async () => {
  const { check, files, answers, done } = windowCheck()
  const end = vi.fn()
  const begin = vi.fn(() => end)
  const lateEnd = vi.fn()
  const late = vi.fn(() => lateEnd)
  check.addCheck(
    async () => true,
    () => false,
    'revokes',
    begin
  )
  check.request(1)
  expect(begin).toHaveBeenCalledOnce()
  const off = check.addCheck(
    async () => true,
    () => false,
    'revokes',
    late
  )
  check.request(2)
  expect(begin).toHaveBeenCalledOnce()
  expect(late).toHaveBeenCalledOnce()
  off()
  expect(lateEnd).toHaveBeenCalledOnce()
  expect(end).not.toHaveBeenCalled()
  files.resolve([])
  await done
  expect(answers).toEqual([true, true])
  expect(end).toHaveBeenCalledOnce()
  expect(lateEnd).toHaveBeenCalledOnce()
})

it.each(['Beginn', 'später Anmeldung', 'Ende'])('bei einem Fehler bei %s bleibt das Fenster offen', async (when) => {
  const { check, files, done, answers } = windowCheck()
  const end = vi.fn()
  const fail = (): never => {
    throw new Error('Probe')
  }
  check.addCheck(
    async () => true,
    () => false,
    'revokes',
    () => end
  )
  const register = () =>
    check.addCheck(
      async () => true,
      () => false,
      'revokes',
      when === 'Ende' ? () => fail : fail
    )
  if (when !== 'später Anmeldung') register()
  check.request(1)
  if (when === 'später Anmeldung') register()
  files.resolve([])
  await done
  expect(answers).toEqual([false])
  expect(end).toHaveBeenCalledOnce()
})
