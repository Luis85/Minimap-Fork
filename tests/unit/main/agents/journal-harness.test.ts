import { expect, it, onTestFinished } from 'vitest'
import { parse } from 'valibot'
import { openAgentJournal } from '@src/main/agents/journal'
import { agentJournalMask } from '@src/main/app/agent-journal-mask'
import { journalEntrySchema, type JournalEntry } from '@src/shared/agents/world'
import { absolutePath } from '@src/shared/brands'
import { memoryFiles } from '@tests/fakes/memory-files'
import { agentBench, ROOT } from './runtime-bench.testutil'

const path = '.minimap/agents/assistant/journal/j1.jsonl'
const worktree = absolutePath('/projects/kopie')
const settle = async () => {
  for (let turn = 0; turn < 400; turn++) await Promise.resolve()
}

it('hält die Antwort ohne Modell als Eingriff fest und schwärzt nur die Journalkopie', async () => {
  const journalMask = agentJournalMask((root) => ({
    limits: {},
    patterns: root === ROOT ? ['ababa', 'm1'] : ['geheim']
  }))
  const bench = agentBench({ journalMask })
  onTestFinished(() => bench.runtime.dispose())
  bench.state.brain = false
  bench.state.view = 'Board geheim ababa'
  bench.runtime.environmentOpened(ROOT)
  bench.runtime.environmentOpened(worktree)
  bench.write('m1', 'Frage ababa geheim', 'c1', worktree)
  await settle()
  expect(bench.turns).toEqual([])
  expect(bench.replies).toMatchObject([{ message: 'm1', text: expect.stringContaining(bench.state.view) }])
  const lines = bench.journal()[0]!.lines
  expect(lines.join('')).not.toMatch(/geheim|ababa/)
  const entries = lines.map((line) => parse(journalEntrySchema, JSON.parse(line)))
  expect(entries).toContainEqual(expect.objectContaining({ kind: 'tick', interventions: ['redacted', 'answered'] }))
  expect(entries).toContainEqual(expect.objectContaining({ kind: 'sent', effectId: 'view-and-offer:m1' }))
  bench.runtime.dispose()
  bench.restart().environmentOpened(worktree)
  await settle()
  expect(bench.chats.reply).toHaveBeenCalledTimes(1)
})

const message: JournalEntry = {
  kind: 'tick',
  at: 10,
  input: { type: 'message', chat: 'c1', message: 'm1', text: 'Frage geheim', environment: ROOT, brain: false },
  effects: [],
  steps: []
}
const old = JSON.stringify(message) + '\n'

it('lässt das Original bei unlesbaren Regeln unberührt, auch nach erfolgreichem Öffnen', async () => {
  const files = memoryFiles({ [path]: old })
  let patterns: string[] | undefined
  const policy = agentJournalMask(() => ({ limits: {}, patterns }))
  const open = () => openAgentJournal(files, ROOT, 'assistant', 'j1', 'project', policy)
  expect(await open()).toEqual({ reason: 'journal-unavailable' })
  patterns = ['geheim']
  const journal = await open()
  if ('reason' in journal) throw Error(journal.reason)
  expect(journal.world.chats['c1']?.messages[0]?.text).not.toContain('geheim')
  patterns = undefined
  expect(await journal.append(message, journal.world)).toBe('failed')
  expect(new TextDecoder().decode(files.contents().get(path))).toBe(old)
})

it('schwärzt beim Kürzen auch die Kopien aus dem noch unveränderten Weltbild', async () => {
  const files = memoryFiles({ [path]: old + '\n'.repeat(512 * 1024) })
  let patterns: string[] = []
  const policy = agentJournalMask(() => ({ limits: {}, patterns }))
  const journal = await openAgentJournal(files, ROOT, 'assistant', 'j1', 'project', policy)
  if ('reason' in journal) throw Error(journal.reason)
  const { world } = journal
  patterns = ['geheim']
  expect(await journal.append({ kind: 'sent', at: 11, chat: 'c1', effectId: 'antwort', text: 'geheim' }, world)).toBe(
    'written'
  )
  expect(world.chats['c1']?.messages[0]?.text).toBe('Frage geheim')
  expect(new TextDecoder().decode(files.contents().get(path))).not.toContain('geheim')
})

it('prüft die Regeln nach dem Lesen der Datei auch für bereits vorhandene Zeilen', async () => {
  const files = memoryFiles({ [path]: old })
  let patterns: string[] = []
  const policy = agentJournalMask(() => ({ limits: {}, patterns }))
  const journal = await openAgentJournal(files, ROOT, 'assistant', 'j1', 'project', policy)
  if ('reason' in journal) throw Error(journal.reason)
  const read = files.readText.bind(files)
  files.readText = async (root, entry, options) => {
    const result = await read(root, entry, options)
    if (entry.endsWith('.jsonl')) patterns = ['geheim']
    return result
  }
  expect(
    await journal.append(
      { kind: 'sent', at: 11, chat: 'c1', effectId: 'antwort', text: 'Antwort geheim' },
      journal.world
    )
  ).toBe('written')
  const saved = new TextDecoder().decode(files.contents().get(path))
  expect(saved).toContain('Frage')
  expect(saved).toContain('Antwort')
  expect(saved).not.toContain('geheim')
})
