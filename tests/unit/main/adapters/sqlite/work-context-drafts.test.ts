import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { workContextClient, type WorkContextStore } from '@src/main/ports/work-context-store'
import { workContextDatabase } from '@src/main/adapters/sqlite/work-context-worker'
import { SCHEMA_STEPS } from '@src/main/adapters/sqlite/work-context-schema'
import type { CheckoutFacts } from '@src/shared/work-contexts/binding'
import { legacyStore } from './legacy-store'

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

/** Die Bestätigung nach Verlust der ersten Sicherungsantwort kennt den Stand der Zeile noch nicht. */
function confirmation({ id, ...draft }: ReturnType<typeof draftOf>) {
  return { ...draft, draftId: id, provenance: { origin: 'user' as const } }
}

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

  it('die Wiederholung nach Antwortverlust belegt nur eine freie Zeile und hat einen eigenen Stand (121)', async () => {
    const mine = draftOf(crypto.randomUUID(), 'Fenster 1')
    const { saved } = valueOf(await store.saveDraft(projectId, id, mine))
    const request = { ...mine, known: saved, retry: true as const }
    valueOf(
      await store.update(projectId, id, {
        operationId: mine.operationId,
        base: mine.base,
        changes: mine.changes,
        draftId: mine.id,
        draftSaved: saved,
        provenance: { origin: 'user' }
      })
    )
    expect(await store.saveDraft(projectId, id, { ...request, operationId: crypto.randomUUID() })).toEqual({
      reason: 'stale'
    })
    const copy = valueOf(await store.saveDraft(projectId, id, request))
    expect(copy.saved).toBeGreaterThan(saved)
    expect(await store.discardDraft(projectId, id, mine.id, saved)).toEqual({ reason: 'newer-draft' })
    const other = valueOf(await store.saveDraft(projectId, id, { ...draftOf(mine.id, 'Fenster 2'), known: copy.saved }))
    expect(await store.saveDraft(projectId, id, { ...request, title: 'Andere Eingabe' })).toEqual({ reason: 'stale' })
    expect(await store.saveDraft(projectId, id, request)).toEqual({ reason: 'newer-draft' })
    expect(valueOf(await store.drafts(projectId, id))).toEqual([other])
  })

  it('nach Verlust beider Antworten liefert nur die identische Zeile den fehlenden Sicherungsstand (121)', async () => {
    const mine = { ...draftOf(crypto.randomUUID(), 'Eingabe'), title: 'Neuer Name' }
    const row = valueOf(await store.saveDraft(projectId, id, mine))
    const request = { ...mine, retry: true as const }
    const written = valueOf(
      await store.update(projectId, id, {
        operationId: mine.operationId,
        base: mine.base,
        title: mine.title,
        changes: mine.changes,
        draftId: mine.id,
        provenance: { origin: 'user' }
      })
    )
    expect(written.revision).toBe(2)
    expect(valueOf(await store.saveDraft(projectId, id, request))).toEqual(row)
    for (const change of [{ base: 2 }, { titleBase: 2 }, { operationId: crypto.randomUUID() }]) {
      const current = valueOf(await store.saveDraft(projectId, id, { ...mine, known: row.saved, ...change }))
      expect(await store.saveDraft(projectId, id, request)).toEqual({ reason: 'newer-draft' })
      expect(valueOf(await store.drafts(projectId, id))).toEqual([current])
    }
  })

  it.each([false, true])(
    'nach A, F und wieder A übernimmt der Abgleich keinen neueren Stand (pending: %s)',
    async (pending) => {
      const mine = draftOf(crypto.randomUUID(), 'A')
      const first = valueOf(await store.saveDraft(projectId, id, mine))
      const changed = { ...mine, changes: draftOf(mine.id, 'F').changes, known: first.saved }
      const other = valueOf(await store.saveDraft(projectId, id, changed))
      const last = valueOf(await store.saveDraft(projectId, id, { ...mine, known: other.saved }))
      expect(last.saved).toBeGreaterThan(first.saved)
      valueOf(await store.update(projectId, id, confirmation(mine)))
      const retry = { ...mine, retry: true as const, ...(pending && { pending: { changes: mine.changes } }) }
      expect(await store.saveDraft(projectId, id, retry)).toEqual({ reason: 'newer-draft' })
      expect(valueOf(await store.drafts(projectId, id))).toEqual([last])
    }
  )

  it('eine unveränderte Sicherung behält den ersten Beleg auch bei noch ausstehender Antwort', async () => {
    const mine = draftOf(crypto.randomUUID(), 'A')
    const first = valueOf(await store.saveDraft(projectId, id, mine))
    const current = valueOf(await store.saveDraft(projectId, id, { ...mine, known: first.saved }))
    expect(current).toEqual(first)
    valueOf(await store.update(projectId, id, confirmation(mine)))
    const retry = { ...mine, retry: true as const, pending: { changes: mine.changes } }
    expect(valueOf(await store.saveDraft(projectId, id, retry))).toEqual(first)
  })

  it.each(['pending', 'fallbackId', 'retry'])(
    'eine Anlage mit %s und ein abgewiesenes Sichern belegen keine Erstanlage',
    async (kind) => {
      const mine = draftOf(crypto.randomUUID(), 'A')
      const request = {
        ...mine,
        ...(kind === 'pending' && { pending: { changes: mine.changes } }),
        ...(kind === 'fallbackId' && { fallbackId: crypto.randomUUID() }),
        ...(kind === 'retry' && { retry: true as const })
      }
      const row = valueOf(await store.saveDraft(projectId, id, request))
      expect(await store.saveDraft(projectId, id, mine)).toEqual({ reason: 'stale' })
      valueOf(await store.update(projectId, id, confirmation(mine)))
      expect(await store.saveDraft(projectId, id, { ...mine, retry: true })).toEqual({ reason: 'newer-draft' })
      expect(valueOf(await store.drafts(projectId, id))).toEqual([row])
    }
  )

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

  it('beendet beim Bestätigen und Wiederholen nur die bestätigte Fassung; eine neuere aus Fenster 2 bleibt', async () => {
    const draftId = crypto.randomUUID()
    const mine = draftOf(draftId, 'Fenster 1')
    const { saved: draftSaved } = valueOf(await store.saveDraft(projectId, id, mine))
    valueOf(await store.saveDraft(projectId, id, { ...draftOf(draftId, 'Fenster 2'), known: draftSaved }))
    const { id: _id, ...content } = mine
    const confirm = { ...content, provenance: { origin: 'user' as const }, draftId, draftSaved }
    const texts = async () => valueOf(await store.drafts(projectId, id)).map(({ changes }) => changes[0])
    // Der zweite Aufruf ist die Wiederholung nach verlorener Antwort; ohne Stand bleibt die Zeile ebenso.
    for (const change of [confirm, confirm, { ...confirm, draftSaved: undefined }]) {
      expect(valueOf(await store.update(projectId, id, change)).entries).toMatchObject([{ text: 'Fenster 1' }])
      expect(await texts()).toEqual([expect.objectContaining({ text: 'Fenster 2' })])
    }
    // Der Vorgang mit dem Stand von Fenster 2 beendet sie.
    const [newer] = valueOf(await store.drafts(projectId, id))
    valueOf(await store.update(projectId, id, { ...confirm, draftSaved: newer!.saved }))
    expect(await texts()).toEqual([])
  })

  it('weist ein Sichern ab, dessen Zeile ein anderes Fenster inzwischen bestätigt oder verworfen hat', async () => {
    const draftId = crypto.randomUUID()
    const first = valueOf(await store.saveDraft(projectId, id, draftOf(draftId, 'Fenster 1')))
    valueOf(await store.discardDraft(projectId, id, draftId, first.saved))
    expect(await store.saveDraft(projectId, id, { ...draftOf(draftId, 'spät'), known: first.saved })).toEqual({
      reason: 'stale'
    })
    expect(valueOf(await store.drafts(projectId, id))).toEqual([])
  })

  it('verwirft nur die genannte Fassung; eine neuere bleibt mit eigenem Grund, ohne Stand jede (118)', async () => {
    const draftId = crypto.randomUUID()
    const first = valueOf(await store.saveDraft(projectId, id, draftOf(draftId, 'Fenster 1')))
    const second = valueOf(
      await store.saveDraft(projectId, id, { ...draftOf(draftId, 'Fenster 2'), known: first.saved })
    )
    for (const stamp of [first.saved, undefined])
      expect(await store.discardDraft(projectId, id, draftId, stamp)).toEqual({ reason: 'newer-draft' })
    expect(valueOf(await store.drafts(projectId, id))).toEqual([second])
    expect(await store.discardDraft(projectId, id, draftId, -1)).toEqual({ reason: 'invalid' })
    // Der bekannte Stand löscht; danach fehlt der Entwurf schon und gilt als verworfen.
    for (const stamp of [second.saved, second.saved, undefined])
      expect(await store.discardDraft(projectId, id, draftId, stamp)).toEqual({ value: true })
    expect(valueOf(await store.drafts(projectId, id))).toEqual([])
  })

  it('behält beim erneuten Sichern desselben Textes den Stand und überschreibt nur das eigene vorige Sichern (118)', async () => {
    const draftId = crypto.randomUUID()
    const save = (text: string, more: object = {}) =>
      store.saveDraft(projectId, id, { ...draftOf(draftId, text), ...more })
    const { saved: known } = valueOf(await save('eins'))
    clock.now += 50
    expect(valueOf(await save('eins', { known })).saved).toBe(known)
    expect(valueOf(await save('eins', { known, title: 'Neu' })).saved).toBeGreaterThan(known)
    const { changes } = draftOf(draftId, 'eins')
    // Nur der Titel weicht ab: Das ist nicht das eigene Sichern.
    expect(await save('zwei', { known, pending: { changes } })).toEqual({ reason: 'stale' })
    expect(await save('zwei', { known, pending: { title: 'Neu', changes } })).toHaveProperty('value')
    expect(valueOf(await store.drafts(projectId, id))).toMatchObject([{ changes: [{ text: 'zwei' }] }])
  })

  it('legt statt `stale` unter der Ersatz-ID an, außer der Entwurf steht schon so da oder ist bestätigt (118)', async () => {
    const draftId = crypto.randomUUID()
    const first = valueOf(await store.saveDraft(projectId, id, draftOf(draftId, 'eins')))
    const last = (text: string, more: object = {}) =>
      store.saveDraft(projectId, id, {
        ...draftOf(draftId, text),
        ...{ known: first.saved, fallbackId: crypto.randomUUID() },
        ...more
      })
    valueOf(await store.saveDraft(projectId, id, { ...draftOf(draftId, 'zwei'), known: first.saved }))
    expect(await last('zwei')).toEqual({ reason: 'stale' })
    expect(await last('zwei', { title: 'Anders' })).toMatchObject({ value: { title: 'Anders' } })
    const made = valueOf(await last('drei'))
    expect(made.id).not.toBe(draftId)
    // Eine vergebene Ersatz-ID überschreibt nichts.
    expect(await last('vier', { fallbackId: made.id })).toEqual({ reason: 'stale' })
    expect(valueOf(await store.drafts(projectId, id))).toHaveLength(3)
    const { id: _id, ...content } = draftOf(draftId, 'fünf')
    valueOf(await store.update(projectId, id, { ...content, title: 'Neu', provenance: { origin: 'user' } }))
    expect(await last('fünf', { title: 'Neu' })).toEqual({ reason: 'stale' })
    expect(await last('fünf', { title: 'Stand' })).toMatchObject({ value: { title: 'Stand' } })
    // Der Text von vor der Basis zählt nicht als bestätigt: Der Nutzer änderte bewusst dorthin zurück.
    expect(await last('Ziel')).toMatchObject({ value: { changes: [{ text: 'Ziel' }] } })
    expect(await last('', { changes: [{ kind: 'remove', id: entry.id, base: 2 }] })).toHaveProperty('value')
  })
})

it('liest, sichert und verwirft Entwürfe eines vorhandenen Bestands ohne neuen Schritt am Schema (118)', async () => {
  const folder = await mkdtemp(join(tmpdir(), 'minimap-drafts-'))
  const path = join(folder, 'bestand.db')
  const known = { ...main, kind: 'git' as const }
  // 18 Schritte: der Bestand vor Ticket 118. Kommt einer dazu, bleibt dieser Test bei den ersten.
  const { projectId, id } = legacyStore(path, SCHEMA_STEPS, known, [entry])
  const raw = new DatabaseSync(path)
  const [draftId, changes] = [crypto.randomUUID(), [{ kind: 'edit', id: entry.id, text: 'vorhanden', base: 1 }]]
  raw
    .prepare('INSERT INTO drafts VALUES(?,?,1,?,NULL,NULL,?,1700)')
    .run(draftId, id, crypto.randomUUID(), JSON.stringify(changes))
  raw.close()
  const execute = workContextDatabase(path)
  const store = workContextClient(async (request) => execute(structuredClone(request)))
  try {
    expect(valueOf(await store.drafts(projectId, id))).toMatchObject([{ id: draftId, saved: 1700, changes }])
    const next = valueOf(await store.saveDraft(projectId, id, { ...draftOf(draftId, 'weiter'), known: 1700 }))
    expect(await store.discardDraft(projectId, id, draftId, 1700)).toEqual({ reason: 'newer-draft' })
    expect(await store.discardDraft(projectId, id, draftId, next.saved)).toEqual({ value: true })
  } finally {
    await store.close()
    await rm(folder, { recursive: true, force: true })
  }
})

describe('Wiederholung nach zwei fehlenden Antworten (121)', { timeout: 30_000 }, () => {
  it.each(['Neustart', 'Neuanlage', 'Neuanlage auf zweiter Verbindung'])(
    'nach %s genügt auch bei stehender Uhr die gleiche Zeile nicht als Beleg',
    async (kind) => {
      const folder = await mkdtemp(join(tmpdir(), 'minimap-retry-'))
      const path = join(folder, 'bestand.db')
      const open = () => {
        const execute = workContextDatabase(path)
        return workContextClient(
          async (request) => execute(structuredClone(request)),
          () => 1000
        )
      }
      const { projectId, id } = legacyStore(path, SCHEMA_STEPS, { ...main, kind: 'git' }, [entry])
      const mine = draftOf(crypto.randomUUID(), 'A')
      let store = open()
      try {
        const row = valueOf(await store.saveDraft(projectId, id, mine))
        valueOf(await store.update(projectId, id, confirmation(mine)))
        if (kind === 'Neustart') {
          await store.close()
          store = open()
        } else {
          const writer = kind === 'Neuanlage' ? store : open()
          try {
            valueOf(await writer.discardDraft(projectId, id, mine.id, row.saved))
            expect(valueOf(await writer.saveDraft(projectId, id, mine))).toEqual(row)
          } finally {
            if (writer !== store) await writer.close()
          }
        }
        expect(await store.saveDraft(projectId, id, { ...mine, retry: true })).toEqual({ reason: 'newer-draft' })
        expect(valueOf(await store.drafts(projectId, id))).toEqual([row])
        expect(valueOf(await store.saveDraft(projectId, id, { ...mine, known: row.saved }))).toEqual(row)
      } finally {
        await store.close()
        await rm(folder, { recursive: true, force: true })
      }
    }
  )
})
