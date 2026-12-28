/**
 * Der echte Bestand der Arbeitsstände in SQLite, im Speicher und ohne Arbeits-Thread, mit einem Projekt und einem Stand: für
 * Tests, die den Store der Oberfläche bis dorthin prüfen (native-agent-sessions/105).
 */
import { vi } from 'vitest'
import { workContextClient } from '@src/main/ports/work-context-store'

function valueOf<T>(reply: { value: T } | { reason: string }): T {
  if ('reason' in reply) throw new Error(reply.reason)
  return reply.value
}

export async function workContextStock() {
  // Als Name geladen: Das Modul braucht Typen von Node, die die Typprüfung der Oberfläche nicht kennt.
  const { workContextDatabase } = await vi.importActual<{
    workContextDatabase: (path: string) => (request: unknown) => unknown
  }>('@src/main/adapters/sqlite/work-context-worker')
  const execute = workContextDatabase(':memory:')
  const store = workContextClient((request) => Promise.resolve(execute(structuredClone(request))))
  const facts = { kind: 'git', path: '/a/main', folder: 'f-a', anchor: 'g-a', anchorPath: '/a/main/.git' } as const
  const binding = valueOf(await store.bind(facts))
  if (binding.kind !== 'bound') throw new Error('Projekt nicht zugeordnet')
  const { projectId } = binding
  const provenance = { origin: 'user' } as const
  const { id } = valueOf(
    await store.create(projectId, { operationId: crypto.randomUUID(), title: 'S', entries: [], provenance })
  )
  const current = async () => valueOf(await store.read(projectId, id))
  /** Jeder Text, der je in einer bestätigten Fassung stand. */
  async function everConfirmed() {
    const texts = new Set<string>()
    for (let revision = 1; revision <= (await current()).revision; revision++)
      for (const { text } of valueOf(await store.revision(projectId, id, revision)).entries) texts.add(text)
    return texts
  }
  return {
    ...{ id, store, projectId, provenance, current, everConfirmed },
    rows: async () => valueOf(await store.drafts(projectId, id))
  }
}
