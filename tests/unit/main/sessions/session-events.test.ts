/**
 * Die eine Quelle der Ereignisse `session.*` (session-ereignisse/01): Was die Abfrage von `claude agents` an
 * Änderungen findet, geht hier mit `kind`, `provider` und der Umgebung aus `cwd` an den Sink.
 */
import { resolve } from 'node:path'
import { describe, expect, it, vi } from 'vitest'
import { createSessionEvents } from '@src/main/sessions/session-events'
import type { EnvironmentFolders } from '@src/main/sessions/session-list'
import { absolutePath } from '@src/shared/brands'
import { recordingEvents } from '@tests/fakes/event-sink'
import { sid } from '@tests/fakes/session-id'

const project = absolutePath(resolve('projekt'))
const inside = absolutePath(resolve('projekt', 'src'))
const worktree = absolutePath(resolve('projekt.worktrees', 'x'))
const open: EnvironmentFolders[] = [{ path: project, roots: [worktree], removed: [] }]

function setup(environments: readonly EnvironmentFolders[] = open) {
  const sink = recordingEvents()
  const lookup = vi.fn(() => environments)
  const source = createSessionEvents({ sink, environments: lookup })
  const payloads = () => sink.events.map(({ name, payload }) => [name, payload])
  return { source, payloads, lookup }
}

describe('CLI-Seite: Änderungen aus der Abfrage', () => {
  it('ein neuer Status kommt mit kind cli, provider claude und der Umgebung des Arbeitsordners', () => {
    const { source, payloads } = setup()

    source.cliChanged({ kind: 'status', sessionId: sid('s1'), status: 'needs-you' }, inside)

    expect(payloads()).toEqual([
      [
        'session.status-changed',
        { sessionId: 's1', status: 'needs-you', kind: 'cli', provider: 'claude', environment: project }
      ]
    ])
  })

  it('ein Arbeitsordner in einem Worktree gehört zur Umgebung, wie in der Liste der Sessions', () => {
    const { source, payloads } = setup()

    source.cliChanged({ kind: 'status', sessionId: sid('s1'), status: 'free' }, absolutePath(resolve(worktree, 'sub')))

    expect(payloads()).toEqual([
      [
        'session.status-changed',
        { sessionId: 's1', status: 'free', kind: 'cli', provider: 'claude', environment: project }
      ]
    ])
  })

  it('ohne Arbeitsordner fehlt die Umgebung, und niemand wird gefragt', () => {
    const { source, payloads, lookup } = setup()

    source.cliChanged({ kind: 'status', sessionId: sid('s1'), status: 'running' }, undefined)

    expect(lookup).not.toHaveBeenCalled()
    expect(payloads()).toEqual([
      ['session.status-changed', { sessionId: 's1', status: 'running', kind: 'cli', provider: 'claude' }]
    ])
  })

  it('außerhalb jeder offenen Umgebung fehlt das Feld, statt leer zu sein', () => {
    const { source, payloads } = setup()

    source.cliChanged({ kind: 'status', sessionId: sid('s1'), status: 'free' }, absolutePath(resolve('anderswo')))

    const [[, payload]] = payloads() as [[string, object]]
    expect(payload).not.toHaveProperty('environment')
    expect(payload).not.toHaveProperty('parent')
  })

  it('das Ende trägt kind und provider, keine Umgebung', () => {
    const { source, payloads, lookup } = setup()

    source.cliChanged({ kind: 'ended', sessionId: sid('s1') }, inside)

    expect(lookup).not.toHaveBeenCalled()
    expect(payloads()).toEqual([['session.ended', { sessionId: 's1', kind: 'cli', provider: 'claude' }]])
  })

  it('ohne Sink meldet sie nichts und wirft nicht', () => {
    const source = createSessionEvents({ sink: undefined, environments: () => open })
    expect(() => source.cliChanged({ kind: 'ended', sessionId: sid('s1') }, undefined)).not.toThrow()
  })
})
