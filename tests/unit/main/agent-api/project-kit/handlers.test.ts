/**
 * `project-kit.*` hinter dem Tor (geteilte-domaene/11): Den Zustand liest jeder Aufrufer mit der Stufe Sehen, Diff,
 * Schreiben und Entfernen erreicht nur das Fenster. Darunter der echte Dienst über Dateien im Speicher.
 */
import { describe, expect, it, vi } from 'vitest'
import { createAgentApiGate } from '@src/main/agent-api'
import { projectKitHandlers } from '@src/main/agent-api/project-kit/handlers'
import {
  projectKitPreview,
  projectKitRemove,
  projectKitStatus,
  projectKitWrite
} from '@src/shared/agent-api/operations/set-up-the-project-kit'
import { entryPath } from '@src/shared/brands'
import { servicesOf } from '@tests/fakes/agent-board'
import { memoryFiles } from '@tests/fakes/memory-files'
import { kitService, sampleKit } from '@tests/fakes/project-kit'
import { codex, ownAgent, owner, U } from '@tests/support/agent-api-example'

const OPERATIONS = [projectKitStatus, projectKitPreview, projectKitWrite, projectKitRemove] as const
const token = 'a'.repeat(64)

function setup(stored: Record<string, string> = {}) {
  const files = memoryFiles(stored)
  const services = servicesOf({ projectKit: kitService(files) })
  const allowed = { ok: true, level: 'control' } as const
  const access = { check: vi.fn(() => allowed), peek: () => allowed, onChange: () => ({ dispose: () => {} }) }
  const gate = createAgentApiGate({ operations: OPERATIONS, handlers: projectKitHandlers({ services }), access })
  const text = async () => {
    const read = await files.readText(U, entryPath('.minimap/kit.mjs'))
    return 'text' in read ? read.text : undefined
  }
  const human = (operation: string, input: object) => gate.forWindow.answer({ operation, caller: owner, input })
  return { access, gate, human, text }
}

describe.each([
  ['ein eigener Agent (minimap-agent)', ownAgent],
  ['ein fremder Client (external)', codex]
])('%s', (_name, caller) => {
  it('liest den Zustand mit der Stufe Sehen', async () => {
    const { access, gate } = setup({ '.minimap/kit.mjs': sampleKit(1) })
    expect(await gate.answer({ operation: 'project-kit.status', caller, input: {} })).toMatchObject({
      ok: true,
      value: { state: 'outdated', installed: 1, offered: 2 }
    })
    expect(access.check).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ required: 'see' }))
  })

  it('schreibt und entfernt auch mit „Steuern“ nie: human-only, die Datei bleibt', async () => {
    const { gate, text } = setup({ '.minimap/kit.mjs': sampleKit(1) })
    for (const [operation, input] of [
      ['project-kit.preview', { action: 'write' }],
      ['project-kit.write', { token, replace: true }],
      ['project-kit.remove', { token, replace: true }]
    ] as const)
      expect(await gate.answer({ operation, caller, input }), operation).toEqual({ reason: 'human-only' })
    expect(await text()).toBe(sampleKit(1))
  })
})

describe('das Fenster', () => {
  it('schreibt nach dem Diff und entfernt nach dem Diff', async () => {
    const { human, text } = setup()
    const shown = async (action: 'write' | 'remove') => {
      const answer = await human('project-kit.preview', { action })
      if ('reason' in answer) throw new Error(answer.reason)
      return { token: (answer.value as { token: string }).token, replace: false }
    }
    expect(await human('project-kit.write', await shown('write'))).toMatchObject({ value: { state: 'current' } })
    expect(await text()).toBe(sampleKit())
    expect(await human('project-kit.remove', await shown('remove'))).toMatchObject({ value: { state: 'missing' } })
    expect(await text()).toBeUndefined()
  })

  it('bekommt den Grund des Dienstes', async () => {
    const { human } = setup({ '.minimap/kit.mjs': 'eigenes Skript' })
    expect(await human('project-kit.write', { token, replace: true })).toEqual({ reason: 'revision-changed' })
    expect(await human('project-kit.preview', { action: 'remove' })).toEqual({ reason: 'kit-foreign' })
  })
})
