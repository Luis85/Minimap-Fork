/** Bereits gespeicherte Runden bleiben auch über der heutigen Versandgrenze lesbar (native-agent-sessions/127). */
import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it, onTestFinished, vi } from 'vitest'
import { headOfEnd } from '@src/main/adapters/app-data/chat-line'
import { writeStand } from '@src/main/adapters/app-data/chat-stand'
import { chatName, endName, idOf, wholeName } from '@src/main/adapters/app-data/chat-text'
import { routeNative } from '@src/main/ipc/routes/native'
import { createConnectionScopes } from '@src/main/page/connection-scope'
import { absolutePath } from '@src/shared/brands'
import { native } from '@src/shared/contract/native'
import { BASE_ATTACHMENT } from '@src/shared/work-contexts/base-context'
import { fakePage } from '@tests/fakes/connection'
import { fakeNativeProvider } from '@tests/fakes/native-agent-provider'
import { fakeNativeFolders } from '@tests/fakes/native-folders'
import { testNativeSessions } from '@tests/fakes/native-registry'
import { routeHarness } from '@tests/support/route-harness'
import { chatFilesIn } from '@tests/unit/main/adapters/app-data/chat-files.testutil'
import { historyIn } from '@tests/unit/main/adapters/app-data/chat-history-crash-fixture'
import { chat } from '@tests/unit/main/adapters/app-data/native-history.testutil'

const empty = chat(0, 0)
const id = idOf(empty)
const name = chatName(id)
const journal = endName(name, 1)
const greeting = 'Hallo'

function references(total: number) {
  const files = Array.from({ length: total - 2 }, (_, index) => ({ kind: 'file', entry: `notiz-${index}.md` }))
  return [...files, { kind: 'quote', text: greeting }, { kind: 'attachment', name: BASE_ATTACHMENT }]
}

function round(index: number, prompt: string, text: string, refs: readonly unknown[] = []) {
  const run = { sessionId: id, runId: `lauf-${index}` }
  const config = { model: 'm', profile: 'read-only', effort: null, cwd: empty.cwd }
  const sequence = index * 3
  const lastRun = { runId: run.runId, config, result: { kind: 'completed' } }
  const events = [
    { ...run, sequence: sequence - 2, kind: 'started', config },
    { ...run, sequence: sequence - 1, kind: 'text-delta', text },
    { ...run, sequence, kind: 'completed' }
  ]
  return {
    snapshot: { ...empty.conversation.snapshot, sequence, lastRun },
    turn: { commandId: `auftrag-${index}`, prompt, references: refs, events }
  }
}

function rounds(refs: readonly unknown[]) {
  return [
    round(1, 'Begrüße mich', greeting),
    round(2, 'Prüfe die Notizen', 'Die Notizen sind vollständig.', refs),
    round(3, 'Was folgt?', 'Die Freigabe.')
  ]
}

const locations = ['Hauptdatei', 'Journal'] as const

/** Schreibt Format 1 direkt, damit der Test auch ohne einen erneuten Versand der alten Runde auskommt. */
function stored(location: (typeof locations)[number], refs: readonly unknown[]) {
  const root = mkdtempSync(join(tmpdir(), 'chat-verweise-'))
  onTestFinished(() => rmSync(root, { recursive: true, force: true }))
  const files = chatFilesIn(root)
  const all = rounds(refs)
  const through = location === 'Hauptdatei' ? 2 : 1
  const history = all.slice(0, through).map(({ turn }) => turn)
  const entry = { ...empty, conversation: { snapshot: all[through - 1]!.snapshot, history } }
  const head = { format: 1, id, environment: empty.environment, name: history[0]!.prompt, through, entry }
  const stand = { old: '', seen: { [id]: { there: '', here: 0 } }, gone: [], leaving: [] }
  expect(writeStand(files, stand)).toEqual({ value: true })
  expect(files.write(wholeName(name), JSON.stringify(head) + '\n')).toEqual({ value: true })
  const lines = all.slice(through).map(({ snapshot, turn }, index) => {
    const { events, ...own } = turn
    const turns = [{ id: own.commandId, own, events }]
    return JSON.stringify({ n: through + index + 1, snapshot, turns }) + '\n'
  })
  expect(files.append(journal, headOfEnd(id) + lines.join(''))).toEqual({ value: true })
  return root
}

function contents(root: string) {
  const folder = join(root, 'native-chats')
  return new Map(readdirSync(folder).map((file) => [file, readFileSync(join(folder, file))]))
}

function reopen(root: string, refs: readonly unknown[]) {
  const history = historyIn(root)
  const read = history.load()
  expect(history.notices()).toEqual([])
  expect(history.fateOf(id)).toBeUndefined()
  if ('reason' in read) throw Error(read.reason)
  expect(read.value).toHaveLength(1)
  const entry = read.value[0]!
  expect(entry.conversation.history).toEqual(rounds(refs).map(({ turn }) => turn))
  return { history, entry }
}

async function snapshotOf(root: string, refs: readonly unknown[]) {
  const sessions = testNativeSessions(historyIn(root), fakeNativeProvider('wait', 'codex'), fakeNativeFolders())
  const scopes = createConnectionScopes(vi.fn())
  const page = fakePage(1)
  const { sessionId } = empty.conversation.snapshot
  const { call } = routeHarness((router) => {
    const routes = routeNative(
      router,
      sessions,
      {
        environmentOf: (sender) => ({
          name: 'Projekt',
          path: sender.id === page.id ? empty.environment : absolutePath('/other')
        })
      },
      scopes.scopeOf
    )
    onTestFinished(() => routes.dispose())
  })
  try {
    expect(await call(native.snapshot, sessionId, fakePage(2))).toEqual({ reason: 'missing' })
    const reply = await call(native.snapshot, sessionId, page)
    if ('reason' in reply) throw Error(reply.reason)
    const current = sessions.find(empty.environment, sessionId)
    if ('reason' in current) throw Error(current.reason)
    expect(current.value.entry.conversation.history).toEqual(rounds(refs).map(({ turn }) => turn))
    return reply.value.history
  } finally {
    scopes.dispose()
    sessions.dispose()
  }
}

describe.each(locations)('Speicherort der zweiten Runde – %s', (location) => {
  it.each([50, 51])('zeigt bei %i gespeicherten Verweisen nur überzählige Anhänge als Namen', async (total) => {
    const refs = references(total)
    const root = stored(location, refs)
    const before = contents(root)
    const history = await snapshotOf(root, refs)
    expect(contents(root)).toStrictEqual(before)
    const [first, second, last] = rounds(refs.slice(0, 50)).map(({ turn }) => turn)
    const extra = total === 51 ? { earlierAttachments: [BASE_ATTACHMENT] } : {}
    expect(history).toEqual([first, { ...second, ...extra }, last])
    if (total === 50) expect(history[1]).not.toHaveProperty('earlierAttachments')
  })

  it.each([50, 51])('erhält alle %i Verweise beim Wiederöffnen und erneuten Sichern', (total) => {
    const refs = references(total)
    expect(refs).toHaveLength(total)
    const root = stored(location, refs)
    const before = contents(root)
    reopen(root, refs)
    expect(contents(root)).toStrictEqual(before)
    const { history, entry } = reopen(root, refs)
    expect(contents(root)).toStrictEqual(before)

    const title = 'Geprüfte Notizen'
    expect(history.save({ ...entry, title })).toEqual({ value: true })
    expect(reopen(root, refs).entry.title).toBe(title)
  })
})

it('überspringt nur die unbekannte Verweisart zwischen den bekannten Verweisen', () => {
  const refs = references(50)
  const root = stored('Journal', [...refs.slice(0, 1), { kind: 'zukünftig' }, ...refs.slice(1)])
  reopen(root, refs)
})

it('meldet eine ungültige abgeschlossene Journalzeile und sichert das beschädigte Ende', () => {
  const refs = references(50)
  const root = stored('Journal', refs)
  const files = chatFilesIn(root)
  expect(files.append(journal, '{"n":4,"fields":{"title":7}}\n')).toEqual({ value: true })
  const damaged = contents(root).get(journal)
  const history = historyIn(root)
  const read = history.load()
  expect(history.notices()).toMatchObject([{ id, reason: 'incomplete' }])
  expect(read).toMatchObject({ value: [{ conversation: { history: rounds(refs).map(({ turn }) => turn) } }] })
  const copies = [...contents(root)].filter(([file]) => file.endsWith('.defekt'))
  expect(copies.map(([, bytes]) => bytes)).toEqual([damaged])
})
