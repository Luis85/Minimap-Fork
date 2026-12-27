/** Endet die Freigabe am Server, lehnt Minimap jede Rückfrage ab, die niemand mehr beantworten kann (remote-control/151). */
import { expect, it } from 'vitest'
import { jsonNativeHistory } from '@src/main/adapters/app-data/native-history'
import { approvalRun } from './approval-run'

const nobody = () => false
const KINDS = ['file', 'command', 'tool', 'question'] as const
const OWN = ['branch', 'events', 'pages', 'links'] as const
type Run = Awaited<ReturnType<typeof approvalRun>>
const ask = ({ request }: Run, id: string, kind: (typeof KINDS)[number]) =>
  request(id, kind, kind === 'tool' ? 'suche' : undefined, undefined, kind === 'command' ? 'npm test' : undefined)
const pendingOf = ({ item }: Run) => (item.snapshot.phase === 'active' ? item.snapshot.pending : [])
const storedOf = ({ data }: Run) => {
  const loaded = jsonNativeHistory(data).load()
  return 'value' in loaded ? loaded.value[0]?.unanswered : undefined
}

it.each(KINDS)('lehnt eine offene Rückfrage der Art „%s“ ab und merkt es am Chat', async (kind) => {
  const run = await approvalRun()
  const { registry, item, answer, settled, decisions } = run
  const asked = ask(run, 'a', kind)
  expect(pendingOf(run)).toHaveLength(1)
  registry.leaveUnattended(nobody)
  await settled()
  expect(answer.mock.calls).toEqual([[{ ...asked, decision: 'deny' }]])
  expect(decisions()).toEqual(['deny'])
  expect(pendingOf(run)).toEqual([])
  expect(item.entry.unanswered).toBe(asked.runId)
  expect(storedOf(run)).toBe(asked.runId)
})

it.each(KINDS)('lehnt auch eine spätere Rückfrage der Art „%s“ im selben Auftrag ab', async (kind) => {
  const run = await approvalRun()
  run.registry.leaveUnattended(nobody)
  expect(run.item.entry.unanswered).toBeUndefined()
  for (const id of ['a', 'b']) {
    ask(run, id, kind)
    await run.settled()
  }
  expect(run.decisions()).toEqual(['deny', 'deny'])
  expect(pendingOf(run)).toEqual([])
})

it.each(OWN)('lehnt Minimaps eigene Frage „%s“ ab, offen wie später', async (kind) => {
  const run = await approvalRun()
  const open = run.item.ask(kind, 'Aufgabe')
  await run.settled()
  expect(pendingOf(run)).toHaveLength(1)
  run.registry.leaveUnattended(nobody)
  expect(await open).toBe('declined')
  expect(await run.item.ask(kind, 'Noch eine')).toBe('declined')
  expect(pendingOf(run)).toEqual([])
  expect(run.answer).not.toHaveBeenCalled()
})

it('erlaubt dadurch nichts: Was Minimap nicht freigeben darf, lehnt es trotz „Alles erlauben“ ab', async () => {
  let allowed = true
  const run = await approvalRun(() => allowed)
  run.item.allowAll(true)
  run.registry.leaveUnattended(nobody)
  ask(run, 'a', 'file')
  await run.settled()
  expect(run.decisions()).toEqual(['approve-session'])
  expect(run.item.entry.unanswered).toBeUndefined()
  allowed = false
  ask(run, 'b', 'file')
  await run.settled()
  expect(run.decisions()).toEqual(['approve-session', 'deny'])
})

it('lässt eine Rückfrage offen, solange im Projekt noch jemand antworten kann', async () => {
  const run = await approvalRun()
  ask(run, 'a', 'file')
  run.registry.leaveUnattended((root) => root === '/a')
  ask(run, 'b', 'question')
  await run.settled()
  expect(pendingOf(run)).toHaveLength(2)
  expect(run.answer).not.toHaveBeenCalled()
})

it('lehnt auch ab, was nach einem Abriss mit dem Lauf zurückkommt', async () => {
  const run = await approvalRun()
  ask(run, 'a', 'file')
  const { snapshot } = run.item
  run.provider.recover = async () => ({ value: snapshot })
  run.registry.leaveUnattended(() => true)
  run.emit({ sessionId: run.sessionId, sequence: snapshot.sequence + 1, kind: 'connection-lost' })
  run.registry.leaveUnattended(nobody)
  await run.settled()
  await run.settled()
  // Der alte Kanal des nachgestellten Anbieters gilt nach dem Abriss nicht mehr: Es zählt, was hinausging.
  expect(run.answer.mock.calls.map(([sent]) => sent.decision)).toEqual(['deny'])
})
