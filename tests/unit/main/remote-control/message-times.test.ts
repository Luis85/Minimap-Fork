/** Wann eine Nachricht ankam (remote-control/310): vom Rechner festgehalten, nie geschätzt. */
import * as v from 'valibot'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { chatHistory } from '@src/shared/remote/chat-history'
import { storedConversation } from '@src/shared/contract/native'
import { catalogueTexts } from '@src/shared/prompts/text-of'
import { fakeNativeProvider } from '@tests/fakes/native-agent-provider'
import { root, shared, startable } from './computer'

beforeEach(() => void vi.useFakeTimers({ toFake: ['Date'], now: 1_000 }))
afterEach(() => void vi.useRealTimers())

/** Ein Chat, dessen Agent auf Zuruf antwortet; die Uhr steht, bis der Test sie stellt. */
async function talking() {
  const provider = fakeNativeProvider('wait')
  provider.capabilities = async () => ({ value: startable })
  const start = vi.spyOn(provider, 'start')
  const parts = await shared({ provider })
  const { chat } = parts
  await (await parts.open('Frage')).start()
  const [row] = await chat.list()
  const read = async (id = row!.id) => (await chat.read(id))!
  const times = async (id?: string) =>
    (await read(id)).history!.entries.map((entry) => (entry.kind === 'message' ? [entry.text, entry.at] : entry.name))
  const report = (event: object) => {
    const { runId, sessionId } = start.mock.lastCall![0]
    provider.report(sessionId, { runId, ...event } as never)
  }
  const item = () => {
    const found = parts.sessions.find(root, start.mock.lastCall![0].sessionId)
    if ('reason' in found) throw Error(found.reason)
    return found.value
  }
  return { ...parts, row: row!, read, times, report, item }
}

it('nennt Auftrag und Beginn der Antwort, auch nachdem sie weiterwuchs', async () => {
  const { times, report } = await talking()
  vi.setSystemTime(9_000)
  report({ kind: 'text-delta', text: ', mehr' })
  expect(await times()).toEqual([
    ['Frage', 1_000],
    ['Hallo, mehr', 1_000]
  ])
})

it('nennt bei einer wartenden Nachricht, wann der Agent sie bekam', async () => {
  const { chat, row, read, times, report } = await talking()
  vi.setSystemTime(2_000)
  expect(await chat.send(row.id, 'Danach', (await read()).sequence)).toEqual({ value: true })
  expect(JSON.stringify((await read()).waiting)).not.toContain('"at"')
  vi.setSystemTime(5_000)
  report({ kind: 'completed' })
  // `vi.waitFor` stellte die Uhr weiter.
  while (!(await times())[2]) await new Promise(setImmediate)
  expect((await times())[2]).toEqual(['Danach', 5_000])
})

it('bleibt nach einem Neustart und im geerbten Teil eines Zweigs dieselbe', async () => {
  const { chat, row, times, report, item } = await talking()
  report({ kind: 'completed' })
  const before = await times()
  const { entry } = item()
  const kept = v.parse(storedConversation, JSON.parse(JSON.stringify(entry.conversation)))
  const again = chatHistory({ entry: { cwd: entry.cwd, conversation: kept } }, catalogueTexts('de'))
  expect(again.map((one) => one.kind === 'message' && [one.text, one.at])).toEqual(before)

  vi.setSystemTime(90_000)
  const { starts } = chat
  const started = await starts.start(
    {
      ...{ request: crypto.randomUUID(), project: (await starts.projects())[0]!.id, provider: 'fake', model: 'm' },
      ...{ effort: null, profile: 'read-only', folder: 'branch', prompt: 'Zweig', branches: [{ session: row.id }] }
    },
    () => true
  )
  if ('reason' in started) throw Error(started.reason)
  expect((await times(started.row.id)).slice(0, 3)).toEqual([...before, ['Zweig', 90_000]])
})
