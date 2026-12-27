import { expect, it } from 'vitest'
import { createAgentActivations } from '@src/main/agents/activations'
import type { AgentActivationFiles } from '@src/main/ports/agent-activations'
import { absolutePath, type AbsolutePath } from '@src/shared/brands'

const folder = absolutePath('/repo')
const other = absolutePath('/anderes')
const owner = { kind: 'owner', environment: folder } as const
const entry = { revision: 'ab'.repeat(32), level: 'see' } as const

function setup() {
  const data = new Map<AbsolutePath, Record<string, unknown>>()
  const files: AgentActivationFiles = {
    key: (root) => root,
    read: (root) => ({ ok: true, value: data.get(root) }),
    update(root, change) {
      const next = change(data.get(root))
      if (next === undefined) return { ok: false, reason: 'unchanged' }
      data.set(root, structuredClone(next) as Record<string, unknown>)
      return { ok: true }
    }
  }
  return { data, files, activations: createAgentActivations(files) }
}

it('bewahrt die Stufe über Neustarts und entfernt nur den genannten Agenten in seinem Ordner', () => {
  const { files, activations } = setup()
  expect(activations.set(owner, 'alice', entry)).toEqual({ ok: true })
  expect(activations.set(owner, 'constructor', entry)).toEqual({ ok: true })
  const higher = { ...entry, level: 'control' } as const
  expect(activations.set({ ...owner, environment: other }, 'alice', higher)).toEqual({ ok: true })
  const restarted = createAgentActivations(files)
  expect(restarted.current(folder, 'alice')).toEqual(entry)
  expect(restarted.set(owner, 'alice', undefined)).toEqual({ ok: true })
  expect(activations.current(folder, 'alice')).toBeUndefined()
  expect(activations.current(folder, 'constructor')).toEqual(entry)
  expect(activations.current(other, 'alice')).toEqual(higher)
})

it('lehnt fehlende Umgebung, ungültige Revision und Kennung gewöhnlicher Sessions ab', () => {
  const { data, activations } = setup()
  expect(activations.set({ kind: 'owner' }, 'alice', entry)).toEqual({ reason: 'not-allowed' })
  expect(activations.set(owner, 'alice', { ...entry, revision: 'x'.repeat(64) })).toEqual({ reason: 'invalid' })
  expect(activations.set(owner, 'minimap', entry)).toEqual({ reason: 'invalid' })
  expect(data.size).toBe(0)
})

const alice = { id: 'alice', ...entry }
it.each([
  { format: 2, agents: [alice] },
  { format: 1, agents: [alice, alice] },
  { format: 1, agents: [alice, { ...alice, id: 'minimap' }] },
  { format: 1, agents: [alice, { ...alice, id: 'bob', level: 'fremd' }] },
  { format: 1, agents: [{ ...alice, disabled: true }] }
])('erteilt aus einer fehlerhaften Datei nichts und erhält sie unverändert (%#)', (broken) => {
  const { activations, data } = setup()
  activations.set(owner, 'alice', entry)
  expect(activations.current(folder, 'alice')).toEqual(entry)
  const stored = { ...broken, folder }
  data.set(folder, stored)
  expect(activations.current(folder, 'alice')).toBeUndefined()
  expect(activations.set(owner, 'alice', entry)).toEqual({ reason: 'failed' })
  expect(data.get(folder)).toBe(stored)
})

it('meldet einen Schreibfehler und gibt bei Lesefehlern keine alte Aktivierung heraus', () => {
  const { activations, files } = setup()
  activations.set(owner, 'alice', entry)
  expect(activations.current(folder, 'alice')).toEqual(entry)
  const read = files.read
  files.read = () => ({ ok: false, reason: 'io' })
  files.update = () => ({ ok: false, reason: 'io' })
  expect(activations.current(folder, 'alice')).toBeUndefined()
  expect(activations.set(owner, 'alice', undefined)).toEqual({ reason: 'failed' })
  files.read = read
  expect(activations.current(folder, 'alice')).toEqual({ ...entry, suspended: true })
})

it('sperrt den alten Stand auch nach Neustart und hebt die Sperre nur durch erneute Freigabe auf', () => {
  const { activations, files } = setup()
  activations.set(owner, 'alice', entry)
  expect(activations.suspend(folder, 'alice', entry.revision)).toEqual({ ok: true })
  const restarted = createAgentActivations(files)
  const suspended = { ...entry, suspended: true } as const
  expect(restarted.current(folder, 'alice')).toEqual(suspended)
  expect(restarted.set(owner, 'alice', suspended)).toEqual({ reason: 'invalid' })
  expect(restarted.set(owner, 'alice', entry)).toEqual({ ok: true })
  expect(restarted.current(folder, 'alice')).toEqual(entry)
})

it('lässt eine andere Revision unberührt und hält eine fehlgeschlagene Sperre im Speicher', () => {
  const { activations, files } = setup()
  activations.set(owner, 'alice', entry)
  expect(activations.suspend(folder, 'alice', 'b'.repeat(64))).toEqual({ ok: true })
  expect(activations.current(folder, 'alice')).toEqual(entry)
  files.update = () => ({ ok: false, reason: 'io' })
  expect(activations.suspend(folder, 'alice', entry.revision)).toEqual({ reason: 'failed' })
  expect(activations.current(folder, 'alice')).toEqual({ ...entry, suspended: true })
})

it('übernimmt eine in einen anderen Ordner kopierte Datei nicht', () => {
  const { activations, data } = setup()
  activations.set(owner, 'alice', entry)
  data.set(other, data.get(folder)!)
  expect(activations.current(other, 'alice')).toBeUndefined()
})
