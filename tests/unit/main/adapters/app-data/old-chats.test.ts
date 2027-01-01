/** Löschen im Bestand vor dem Umzug (remote-control/375): Nur der gelöschte Chat verschwindet, sonst nichts. */
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, describe, expect, it } from 'vitest'
import { dropOldChats, withoutChats } from '@src/main/adapters/app-data/old-chats'
import { idOf } from '@src/main/adapters/app-data/chat-text'
import { decodeNative } from '@src/main/adapters/app-data/native-history'
import { markOf, withTail } from '@src/main/adapters/app-data/native-history-tail'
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

it('ein passendes Ende bleibt daneben und gilt weiter', () => {
  const entries = [gone, other].map((entry) => ({ from: 0, entry }))
  const next = withoutChats(whole, { format: 1, base: markOf(whole.entries as never), entries }, ids)
  expect(next?.whole.entries).toEqual([kept])
  expect(next?.tail?.entries).toEqual([entries[1]])
  expect(withTail(next?.whole, next?.tail)).toEqual({ value: { format: 1, entries: [kept, other] } })
})

describe('die Dateien', () => {
  const folder = mkdtempSync(join(tmpdir(), 'minimap-old-chats-'))
  afterAll(() => rmSync(folder, { recursive: true, force: true }))
  const files = { whole: join(folder, 'whole.json'), tail: join(folder, 'tail.json') }
  const drop = () => dropOldChats({ files, ids, retryBusy: false })

  it('die übrigen Chats stehen danach Zeichen für Zeichen da, auch wenn im Ende neue Felder stehen', () => {
    // Diese Felder kennt Beta 9 nicht; mit ihnen in der großen Datei läse sie keinen einzigen Chat.
    const { conversation } = kept
    const snapshot = { ...conversation.snapshot, allowsAll: true, contextUsage: { current: 5 } }
    const newer = { from: 0, entry: { ...kept, conversation: { ...conversation, snapshot } } }
    const entries = [gone, kept, other]
    const tail = { version: 1, format: 1, base: markOf(entries as never), entries: [newer] }
    writeFileSync(files.whole, JSON.stringify({ version: 1, format: 1, entries }, null, 2))
    writeFileSync(files.tail, JSON.stringify(tail))
    expect(drop()).toBe(true)
    expect(readFileSync(files.whole, 'utf8')).toBe(JSON.stringify({ version: 1, format: 1, entries: [kept, other] }))
    expect(JSON.parse(readFileSync(files.tail, 'utf8')).entries).toEqual([newer])
  })

  it('ohne Ende entsteht keines', () => {
    writeFileSync(files.whole, JSON.stringify({ version: 1, ...whole }))
    rmSync(files.tail, { force: true })
    expect(drop()).toBe(true)
    expect(existsSync(files.tail)).toBe(false)
  })
})
