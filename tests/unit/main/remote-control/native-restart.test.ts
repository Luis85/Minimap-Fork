/** Nach einem Kernabsturz kann das Handy keine unklare native Session freigeben. */
import { expect, it, vi } from 'vitest'
import { storedFile } from '@src/main/adapters/app-data/call-files'
import { APP_FILES } from '@src/main/ports/app-data'
import { nativeAppData } from '@tests/fakes/native-app-data'
import { fakeNativeProvider } from '@tests/fakes/native-agent-provider'
import { confirmedSession, testSessionRegister } from '@tests/fakes/session-service'
import { shareable, shared } from './computer'

it('lässt das Handy erst nach der Freigabe am Rechner einen abgerissenen nativen Chat fortsetzen', async () => {
  const data = nativeAppData()
  const file = storedFile(data, APP_FILES.sessionRegister)
  const open = (pid: number) => {
    const turnProcess = { pid, startedAt: pid, startOf: () => 'eins', exited: (old: number) => old !== pid }
    return testSessionRegister({ ...file, turnProcess }, { error: vi.fn() })
  }

  const before = open(12)
  const first = shareable({ data, sessionRegister: before })
  const { sessionId, start } = await first.open()
  await start()
  expect(before.read.get(sessionId)?.activity).toBe('running')
  // Nur die Registerdatei sichern. Weder den Lauf abschließen noch den Schreiber freigeben.
  before.shutdown()

  const sessionRegister = open(20)
  const provider = fakeNativeProvider('wait')
  const resumed = vi.spyOn(provider, 'resume')
  const begun = vi.spyOn(provider, 'start')
  const { chat } = await shared({ data, sessionRegister, provider })
  const { id } = (await chat.list())[0]!
  const send = async () => chat.send(id, 'Weiter', (await chat.read(id))!.sequence)
  expect(await send()).toEqual({ reason: 'busy' })
  expect(sessionRegister.read.get(sessionId)?.lifecycle).toBe('unclear')
  expect(resumed).not.toHaveBeenCalled()
  expect(begun).not.toHaveBeenCalled()

  expect(await sessionRegister.commands.settle(sessionId, confirmedSession())).toBe('clear')
  expect(await send()).toEqual({ value: true })
  expect(resumed).toHaveBeenCalledOnce()
  expect(begun).toHaveBeenCalledOnce()
})
