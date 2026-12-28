import { entryPath } from '@src/shared/brands'
import { parse } from 'valibot'
import { expect, it, vi } from 'vitest'
import { jsonNativeHistory } from '@src/main/adapters/app-data/native-history'
import { nativeHistoryEntry } from '@src/main/ports/native-history'
import { createJournalWriter } from '@src/main/sessions/harness-journal'
import { nativeAppData } from '@tests/fakes/native-app-data'

function active() {
  const run = { runId: 'lauf', sessionId: 'f322da44-255f-4d82-9a60-32c16c733616' }
  const request = {
    requestId: 'frage',
    actionId: 'aktion',
    kind: 'file',
    subject: 'privat',
    choices: ['privat'],
    change: { operation: 'write', preview: 'privat' }
  }
  const tool = {
    actionId: 'werkzeug',
    action: 'file',
    status: 'completed',
    provenance: 'provider',
    previous: 'privat',
    target: 'privat',
    previewPath: 'privat',
    diff: { base: 'privat', coverage: 'complete', text: 'privat' },
    output: { text: 'privat', truncated: false }
  }
  const block = {
    blockId: 'eins',
    order: 0,
    messageId: 'antwort',
    author: 'agent',
    origin: 'provider',
    version: 1,
    status: 'complete',
    alt: 'privat',
    type: 'code',
    code: 'privat'
  }
  const events = [
    { ...run, sequence: 1, kind: 'requested', request },
    { ...run, sequence: 2, kind: 'tool', tool },
    { ...run, sequence: 3, kind: 'block', block },
    { ...run, sequence: 4, kind: 'reasoning', text: 'pri', observedAt: 1 },
    { ...run, sequence: 5, kind: 'reasoning', text: 'vat', observedAt: 2 }
  ]
  const file = { path: 'privat', patch: '+privat', verified: true, sequence: 2, added: 1, removed: 0, clipped: false }
  return parse(nativeHistoryEntry, {
    kind: 'native',
    cwd: '/projekt',
    environment: '/projekt',
    verifiedDiffs: [{ commandId: 'eins', files: [file] }],
    mail: [
      {
        id: run.sessionId,
        sessionId: run.sessionId,
        actor: 'human',
        name: 'privat',
        text: 'privat',
        created: 1,
        voices: [],
        summaries: [{ id: run.sessionId, status: 'answered', included: [], answer: 'privat' }]
      }
    ],
    conversation: {
      snapshot: {
        ...run,
        phase: 'active',
        providerId: 'claude',
        accountId: 'konto',
        threadId: 'faden',
        config: { profile: 'approval', effort: null, model: 'modell', cwd: '/projekt' },
        sequence: events.length,
        lastRun: null,
        pending: [request]
      },
      // Alte Verläufe hatten noch keine Referenzliste.
      history: [{ commandId: 'eins', prompt: 'privat', events }]
    }
  })
}

it('schützt Freigabe, Blöcke, Werkzeug und gesicherte Diffs bei jeder Sicherung, ohne den Live-Stand zu ändern', () => {
  const store = jsonNativeHistory(nativeAppData())
  let patterns = ['privat']
  const save = createJournalWriter(store, () => ({ limits: {}, patterns }))
  const entry = active()
  const original = structuredClone(entry)
  expect(save([entry], false)).toEqual({ value: true })
  patterns = []
  expect(save([entry], false)).toEqual({ value: true })
  expect(entry).toEqual(original)
  const saved = store.load()
  if ('reason' in saved) throw Error(saved.reason)
  expect(JSON.stringify(saved.value)).not.toContain('privat')
  expect(saved.value[0]?.mail?.[0]?.summaries[0]?.answer).toBe('██████')
  expect(saved.value[0]?.verifiedDiffs?.[0]?.files[0]?.patch).toBe('+██████')
  expect(saved.value[0]?.conversation.history[0]?.events.slice(-2)).toMatchObject([{ text: '███' }, { text: '███' }])
})

it('lässt bei unlesbaren Regeln den ganzen letzten Stand erhalten und erlaubt späteres Nachholen', () => {
  const store = jsonNativeHistory(nativeAppData())
  const replace = vi.spyOn(store, 'replace')
  const entry = active()
  let patterns: string[] | undefined = ['privat']
  const save = createJournalWriter(store, () => ({ limits: {}, patterns }))
  expect(save([entry], false)).toEqual({ value: true })
  const before = store.load()
  entry.title = 'Neu privat'
  for (const invalid of [undefined, ['']]) {
    patterns = invalid
    expect(save([entry], false)).toEqual({ reason: 'storage' })
    expect(store.load()).toEqual(before)
  }
  expect(replace).toHaveBeenCalledOnce()
  patterns = []
  expect(save([entry], false)).toEqual({ value: true })
  expect(store.load()).toMatchObject({ value: [{ title: 'Neu ██████' }] })
})

it('erhält bei wechselnden vollen Listen überlappende Treffer aus beiden Regeln', () => {
  const store = jsonNativeHistory(nativeAppData())
  const entry = active()
  let patterns = ['priv', ...Array.from({ length: 63 }, (_, i) => 'muster' + i)]
  const save = createJournalWriter(store, () => ({ limits: {}, patterns }))
  expect(save([entry], false)).toEqual({ value: true })
  patterns = ['ivat']
  expect(save([entry], false)).toEqual({ value: true })
  expect(store.load()).toMatchObject({ value: [{ conversation: { history: [{ prompt: '██████' }] } }] })
})

it('zählt auch eine Schwärzung ausschließlich in der offenen Vorschau und verwirft veraltete Leseergebnisse', () => {
  const hidden = new WeakSet<object>()
  let patterns: string[] | undefined = ['nur-Vorschau']
  const save = createJournalWriter(jsonNativeHistory(nativeAppData()), () => ({ limits: {}, patterns }), hidden)
  const entry = active()
  const { snapshot, history } = entry.conversation
  if (snapshot.phase !== 'active') throw Error('Kein Lauf')
  snapshot.pending[0]!.change!.preview = 'nur-Vorschau'
  expect(save([entry], false)).toEqual({ value: true })
  expect(hidden.has(history[0]!)).toBe(true)
  const first = save.read([entry])
  expect(first.current?.()).toBe(true)
  patterns = ['privat']
  expect(first.current?.()).toBe(false)
  const next = save.read([entry])
  expect(JSON.stringify(next)).not.toMatch(/privat|nur-Vorschau/)
  expect(next.mask?.(snapshot.sessionId)?.('privat')).toBe('██████')
  patterns = undefined
  expect(next.current?.()).toBe(false)
  expect(save.read([entry])).toEqual({ reason: 'storage' })
})

it('entfernt vertrauliche Verweisziele nur in der Protokollkopie und behält andere Verweise', () => {
  const store = jsonNativeHistory(nativeAppData())
  const save = createJournalWriter(store, () => ({ limits: {}, patterns: ['privat'] }))
  const entry = active()
  entry.conversation.history[0]!.references = [
    { kind: 'attachment', name: 'privat.txt' },
    { kind: 'file', entry: entryPath('privat/test.ts') },
    { kind: 'skill', id: 'privat' },
    { kind: 'quote', text: 'privat' },
    { kind: 'attachment', name: 'offen.txt' }
  ]
  expect(save([entry], false)).toEqual({ value: true })
  const saved = store.load()
  if ('reason' in saved) throw Error(saved.reason)
  expect(saved.value[0]?.conversation.history[0]?.references).toEqual([
    { kind: 'quote', text: '██████' },
    { kind: 'attachment', name: 'offen.txt' }
  ])
  expect(entry.conversation.history[0]!.references).toHaveLength(5)
})
