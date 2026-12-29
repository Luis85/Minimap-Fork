/** Löschen im Bestand vor dem Umzug (remote-control/375): Nur der gelöschte Chat verschwindet, sonst nichts. */
import { expect, it } from 'vitest'
import { withoutChats } from '@src/main/adapters/app-data/old-chats'
import { idOf } from '@src/main/adapters/app-data/chat-text'
import { decodeNative } from '@src/main/adapters/app-data/native-history'
import { markOf } from '@src/main/adapters/app-data/native-history-tail'
import { chat } from './native-history.testutil'

const [gone, kept, other] = [chat(0, 2, 'geheim'), chat(1, 2), chat(2, 1, 'nur im Ende')]
const whole = { format: 1, entries: [gone, kept] }
const ids = [idOf(gone)]

it('ein Ende, das zu einem anderen Stand gehört, bleibt; nur der Gelöschte geht auch dort hinaus', () => {
  const entries = [gone, other].map((entry) => ({ from: 0, entry }))
  const next = withoutChats(whole, { format: 1, base: 'anderer Stand', entries }, ids)
  expect(next?.whole.entries).toEqual([kept])
  expect(next?.tail).toEqual({ format: 1, base: 'anderer Stand', entries: [entries[1]] })
})

it('ein Ende in fremder Form bleibt unberührt, samt der großen Datei', () => {
  expect(withoutChats(whole, { format: 1, base: 'x', entries: 'nur im Ende' }, ids)).toBeUndefined()
})

it('ein Ende, das den Bestand unlesbar machte, geht nicht in ihn ein', () => {
  const broken = { conversation: { snapshot: { sessionId: idOf(kept) }, history: [] } }
  const tail = { format: 1, base: markOf(whole.entries as never), entries: [{ from: 0, entry: broken }] }
  const next = withoutChats(whole, tail, ids)
  expect(decodeNative(next?.whole)).toEqual({ value: [kept] })
  expect(JSON.stringify(next?.tail)).toContain(idOf(kept))
})

it('ein passendes Ende geht in die große Datei ein und ist danach leer', () => {
  const tail = { format: 1, base: markOf(whole.entries as never), entries: [{ from: 0, entry: other }] }
  const next = withoutChats(whole, tail, ids)
  expect(next?.whole.entries).toEqual([kept, other])
  expect(next?.tail).toEqual({ format: 1, base: '', entries: [] })
})
