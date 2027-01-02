/** Der Aufrufer kennt beim Löschen nur den übergeordneten Ordner, beim Statuswechsel nur die Notiz (dateien/94). */
import { expect, it, onTestFinished, vi } from 'vitest'
import { gateOver } from '@tests/files/data-folder-operations'
import { contentsOf, dataFolderWorld, SECRET_TEXT } from '@tests/files/data-folder-world'
import { writingOver } from '@tests/fakes/file-writing'
import { asObject } from '@src/shared/util/as-object'
import { writeExamples } from '@tests/support/file-examples'

const stored = { 'dokument.md': SECRET_TEXT }

it.each(['external', 'minimap-agent'] as const)(
  'schützt den übergeordneten Ordner auch vor %s mit Steuerung',
  async (caller) => {
    const world = await dataFolderWorld('above', stored, { dataName: 'Profil/Minimap' })
    onTestFinished(world.dispose)
    const trash = vi.fn(async () => {})
    const gate = gateOver(world, { fileWriting: writingOver(world.files, { trash }) })
    const before = await contentsOf(world.root)
    for (const options of [{}, { permanent: true }]) {
      const { answer } = await gate.answer('files.delete', { paths: ['Profil'], ...options }, caller)
      expect(answer).toMatchObject({ reason: 'outside-scope' })
      expect(trash).not.toHaveBeenCalled()
      expect(await contentsOf(world.root)).toEqual(before)
    }
  }
)

it.each(['external', 'minimap-agent'] as const)(
  'prüft bei %s auch den in der Notiz gespeicherten Pfad',
  async (caller) => {
    const world = await dataFolderWorld('above', stored)
    onTestFinished(world.dispose)
    const gate = gateOver(world, { fileWriting: writingOver(world.files) })
    const operation = 'files.save-review-note'
    const created = await gate.gate.forWindow.answer({
      caller: { kind: 'owner', environment: world.environment },
      operation,
      input: { action: 'create', path: world.entry('dokument.md'), body: 'Bitte prüfen.' }
    })
    if ('reason' in created) throw new Error(created.reason)
    const { note, version } = asObject(created.value)
    const input = { action: 'status', id: asObject(note)['id'], version, status: 'review' }
    const before = await contentsOf(world.root)
    expect((await gate.answer(operation, input, caller)).answer).toMatchObject({ reason: 'outside-scope' })
    expect(await contentsOf(world.root)).toEqual(before)
  }
)

it.each([
  { situation: 'link', open: false },
  { situation: 'link', open: true },
  { situation: 'beside', open: true }
] as const)('lässt keine Schreiboperation über Verweise zu ($situation, offen $open)', async ({ situation, open }) => {
  const world = await dataFolderWorld(situation, { 'docs/Plan.md': SECRET_TEXT }, { open })
  onTestFinished(world.dispose)
  const gate = gateOver(world, { fileWriting: writingOver(world.files) })
  const before = await contentsOf(world.root)
  for (const [operation, input] of Object.entries(writeExamples('docs/Plan.md'))) {
    for (const caller of ['external', 'minimap-agent'] as const) {
      if (operation === 'files.save-review-note' && caller === 'minimap-agent') continue
      expect((await gate.answer(operation, input, caller)).answer, operation).toMatchObject({ reason: 'outside-scope' })
    }
  }
  expect(await contentsOf(world.root)).toEqual(before)
})

it('erlaubt dem Minimap-Agenten mit Steuerung nur die Übergabe zur Prüfung', async () => {
  const world = await dataFolderWorld('above', stored, { beside: { 'Plan.md': 'Plan' } })
  onTestFinished(world.dispose)
  const gate = gateOver(world, { fileWriting: writingOver(world.files) })
  const operation = 'files.save-review-note'
  const create = { action: 'create', path: 'Plan.md', body: 'Bitte prüfen.' }
  const agent = async (input: object) => (await gate.answer(operation, input, 'minimap-agent')).answer
  expect(await agent(create)).toMatchObject({ reason: 'review-forbidden' })
  const created = await gate.gate.forWindow.answer({
    caller: { kind: 'owner', environment: world.environment },
    operation,
    input: create
  })
  if ('reason' in created) throw new Error(created.reason)
  const { note, version } = asObject(created.value)
  const update = { action: 'status', id: asObject(note)['id'], version }
  expect(await agent({ ...update, status: 'done' })).toMatchObject({ reason: 'review-forbidden' })
  expect(await agent({ ...update, status: 'review' })).toMatchObject({ value: { note: { status: 'review' } } })
})
