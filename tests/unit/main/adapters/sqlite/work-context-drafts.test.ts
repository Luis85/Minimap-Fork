import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { openStore, SCHEMA_STEPS } from '@src/main/adapters/sqlite/work-context-schema'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { workContextClient, type WorkContextStore } from '@src/main/ports/work-context-store'
import { workContextDatabase } from '@src/main/adapters/sqlite/work-context-worker'
import type { CheckoutFacts } from '@src/shared/work-contexts/binding'

vi.mock('@src/main/adapters/sqlite/work-context-worker?modulePath', () => ({ default: '' }))

const main: CheckoutFacts = { kind: 'git', path: '/a/main', folder: 'f-a', anchor: 'g-a', anchorPath: '/a/main/.git' }
const entry = { id: '5d0f2a52-35a1-4d5e-9a3b-2f4f0b0c1a01', section: 'notes', text: 'Ziel' }
const valueOf = <T>(reply: { value: T } | { reason: string }): T => {
  if (!('value' in reply)) throw new Error(reply.reason)
  return reply.value
}
const draftOf = (draftId: string, text: string) => ({
  id: draftId,
  base: 1,
  operationId: crypto.randomUUID(),
  changes: [{ kind: 'edit' as const, id: entry.id, text, base: 1 }]
})

// Ein Bestand anlegen und öffnen dauert unter Windows in CI länger als 5 s (bis 8 s gemessen).
describe('Ein Entwurf in zwei Fenstern (P1-7, S-62)', { timeout: 30_000 }, () => {
  let store: WorkContextStore
  let projectId: string
  let id: string
  // Die Uhr steht: Auch in derselben Millisekunde überschreibt kein Fenster das andere.
  const clock = { now: 1000 }
  beforeEach(async () => {
    const execute = workContextDatabase(':memory:')
    store = workContextClient(
      async (request) => execute(structuredClone(request)),
      () => clock.now
    )
    const bound = valueOf(await store.bind(main))
    if (bound.kind !== 'bound') throw new Error('nicht gebunden')
    projectId = bound.projectId
    const made = await store.create(projectId, {
      operationId: crypto.randomUUID(),
      title: 'Stand',
      entries: [entry],
      provenance: { origin: 'user' }
    })
    id = valueOf(made).id
  })
  afterEach(() => store.close())

  it('weist ein Sichern über einen inzwischen fremd gesicherten Entwurf ab, statt ihn zu überschreiben', async () => {
    const draftId = crypto.randomUUID()
    const first = valueOf(await store.saveDraft(projectId, id, draftOf(draftId, 'Fenster 1')))
    // Fenster 2 übernimmt den gesicherten Entwurf und sichert ihn weiter.
    const adopted = valueOf(await store.drafts(projectId, id))[0]
    expect(adopted?.saved).toBe(first.saved)
    const second = valueOf(
      await store.saveDraft(projectId, id, { ...draftOf(draftId, 'Fenster 2'), known: first.saved })
    )
    expect(second.saved).toBeGreaterThan(first.saved)
    // Fenster 1 kennt nur seinen eigenen Stand der Zeile: abgewiesen, der Entwurf von Fenster 2 bleibt.
    expect(await store.saveDraft(projectId, id, { ...draftOf(draftId, 'Fenster 1b'), known: first.saved })).toEqual({
      reason: 'stale'
    })
    expect(await store.saveDraft(projectId, id, draftOf(draftId, 'ohne Stand'))).toEqual({ reason: 'stale' })
    const stored = valueOf(await store.drafts(projectId, id))
    expect(stored.map((draft) => draft.changes[0])).toEqual([expect.objectContaining({ text: 'Fenster 2' })])
  })

  it('weist ein Sichern ab, dessen Zeile ein anderes Fenster inzwischen bestätigt oder verworfen hat', async () => {
    const draftId = crypto.randomUUID()
    const first = valueOf(await store.saveDraft(projectId, id, draftOf(draftId, 'Fenster 1')))
    valueOf(await store.discardDraft(projectId, id, draftId))
    expect(await store.saveDraft(projectId, id, { ...draftOf(draftId, 'spät'), known: first.saved })).toEqual({
      reason: 'stale'
    })
    expect(valueOf(await store.drafts(projectId, id))).toEqual([])
  })

  it('verwirft bei stehender Uhr weder eine spätere Sicherung noch eine Wiederanlage', async () => {
    const draftId = crypto.randomUUID()
    const draft = draftOf(draftId, 'Erste Fassung')
    const first = valueOf(await store.saveDraft(projectId, id, draft))
    const discard = (known: number | null) => store.discardDraft(projectId, id, draftId, known)
    for (const invalid of [-1, 0.1, 2 ** 53]) expect(await discard(invalid)).toEqual({ reason: 'invalid' })
    const later = valueOf(
      await store.saveDraft(projectId, id, { ...draftOf(draftId, 'Fenster B'), known: first.saved })
    )
    expect(await discard(first.saved)).toEqual({ reason: 'stale' })
    expect(valueOf(await store.drafts(projectId, id))).toEqual([later])
    expect(await discard(later.saved)).toEqual({ value: true })
    const again = valueOf(await store.saveDraft(projectId, id, draft))
    expect(again.saved).toBeGreaterThan(later.saved)
    expect(await discard(first.saved)).toEqual({ reason: 'stale' })
    expect(await discard(null)).toEqual({ reason: 'stale' })
    expect(await store.saveDraft(projectId, id, { ...draft, known: first.saved })).toEqual({ reason: 'stale' })
    expect(valueOf(await store.drafts(projectId, id))).toEqual([again])
  })
})

it.each([15, 16])(
  'erhält Entwürfe aus Schema %i und vergibt ihre Sicherungsstände nach Wiederanlage nicht erneut',
  { timeout: 30_000 },
  async (version) => {
    const directory = await mkdtemp(join(tmpdir(), 'arbeitsstand-'))
    const path = join(directory, 'work-contexts.sqlite')
    const projectId = crypto.randomUUID()
    const id = crypto.randomUUID()
    const draft = draftOf(crypto.randomUUID(), 'Vor der Anhebung')
    const oldStamp = 2000
    try {
      const before = SCHEMA_STEPS.slice(0, version)
      const old = openStore(path, before)
      if ('reason' in old) throw new Error(old.reason)
      try {
        expect(old.db.prepare('PRAGMA user_version').get()).toEqual({ user_version: version })
        old.db.prepare('INSERT INTO projects VALUES(?,?,?,?,?)').run(projectId, 'git', 'Projekt', 'Ordner', 1)
        old.db.prepare('INSERT INTO contexts(contextId,projectId,revision,created) VALUES(?,?,1,1)').run(id, projectId)
        if (version === 16) old.db.prepare('UPDATE contexts SET purpose=?').run('package')
        old.db
          .prepare(
            "INSERT INTO revisions(contextId,revision,generation,origin,title,created) VALUES(?,1,1,'user','Stand',1)"
          )
          .run(id)
        old.db
          .prepare('INSERT INTO drafts VALUES(?,?,1,?,NULL,NULL,?,?)')
          .run(draft.id, id, draft.operationId, JSON.stringify(draft.changes), oldStamp)
      } finally {
        old.db.close()
      }
      // Auch nach späteren Schemaerweiterungen den Schritt für die Fassung selbst prüfen.
      const upgraded = openStore(path, SCHEMA_STEPS.slice(0, 17))
      if ('reason' in upgraded) throw new Error(upgraded.reason)
      try {
        expect(upgraded.db.prepare('PRAGMA user_version').get()).toEqual({ user_version: 17 })
        expect(upgraded.db.prepare('SELECT lastDraftSaved FROM store').get()).toEqual({ lastDraftSaved: oldStamp })
        expect(upgraded.db.prepare('SELECT purpose FROM contexts').get()).toEqual({
          purpose: version === 16 ? 'package' : null
        })
      } finally {
        upgraded.db.close()
      }
      expect(openStore(path, SCHEMA_STEPS.slice(0, 16))).toEqual({ reason: 'unsupported-version' })
      const execute = workContextDatabase(path)
      const current = workContextClient(
        async (request) => execute(request),
        () => 1000
      )
      try {
        expect(valueOf(await current.drafts(projectId, id))).toEqual([{ ...draft, saved: oldStamp }])
        valueOf(await current.discardDraft(projectId, id, draft.id, oldStamp))
        const again = valueOf(await current.saveDraft(projectId, id, draft))
        expect(again.saved).toBeGreaterThan(oldStamp)
        expect(await current.discardDraft(projectId, id, draft.id, oldStamp)).toEqual({ reason: 'stale' })
        expect(valueOf(await current.drafts(projectId, id))).toEqual([again])
      } finally {
        await current.close()
      }
      expect(openStore(path, before)).toEqual({ reason: 'unsupported-version' })
    } finally {
      await rm(directory, { force: true, recursive: true })
    }
  }
)
