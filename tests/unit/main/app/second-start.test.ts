/** Ein Start der App neben einem laufenden Kern (agenten-zugriff/33): still, oder mit dem Grund ohne Anzeige. */
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { compose } from '@src/main/app/compose'
import { CORE_WITHIN_MS } from '@src/main/app/second-start'
import type { AppParts } from '@src/main/app/app-parts'
import { fakeShell, parts, useComposeFolder } from './compose-fakes'

useComposeFolder()

let said: string
beforeEach(() => {
  vi.useFakeTimers()
  said = ''
  vi.spyOn(process.stderr, 'write').mockImplementation((text) => {
    said += String(text)
    return true
  })
})
afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

type Windows = Awaited<ReturnType<NonNullable<AppParts['runningCore']>['windows']>>

function start(windows: () => Windows, display = true) {
  const { shell, spy, registered } = fakeShell({ single: false, display })
  const tell = vi.fn()
  compose({ ...parts(), runningCore: { windows: async () => windows(), tell } }, shell)
  return { exit: spy.exit, tell, registered }
}

it('kann der Kern Fenster öffnen, endet der Start still mit 0', async () => {
  const { exit, tell, registered } = start(() => 'any')
  await vi.advanceTimersByTimeAsync(0)
  expect(exit).toHaveBeenCalledExactlyOnceWith(0)
  expect(tell).not.toHaveBeenCalled()
  expect(said).toBe('')
  expect(registered().ipc).toBe(0)
})

it.each([true, false])('hat der Kern keine Anzeige, nennt der Start es als Wort (eigene Anzeige: %s)', async (own) => {
  const { exit, tell } = start(() => 'none', own)
  await vi.advanceTimersByTimeAsync(0)
  expect(said).toBe(
    'Der laufende Kern hat keine Anzeige. Er kann kein Fenster öffnen. Erst „minimap stop“, dann Minimap starten.\n'
  )
  expect(exit).toHaveBeenCalledExactlyOnceWith(1)
  // Ein Dialog ohne eigene Anzeige beendete den Prozess, bevor er etwas sagt.
  expect(tell).toHaveBeenCalledTimes(own ? 1 : 0)
})

it('startet der Kern noch, wartet der Start auf dessen Tür, aber nicht ewig', async () => {
  const core: { windows: Windows } = { windows: undefined }
  const waiting = start(() => core.windows)
  await vi.advanceTimersByTimeAsync(1_000)
  expect(waiting.exit).not.toHaveBeenCalled()
  core.windows = 'none'
  await vi.advanceTimersByTimeAsync(200)
  expect(waiting.exit).toHaveBeenCalledExactlyOnceWith(1)
  const never = start(() => undefined)
  await vi.advanceTimersByTimeAsync(CORE_WITHIN_MS)
  expect(never.exit).toHaveBeenCalledExactlyOnceWith(0)
})
