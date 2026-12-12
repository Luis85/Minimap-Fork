import type { FakeTransport } from '../support/fake-transport'
import { sid } from '../fakes/session-id'
import { contract } from '../../src/shared/contract'
import type { HistoryAction, HistoryReply, LocalVersion } from '../../src/shared/markdown-history'
import type { ReviewChange, ReviewSaved } from '../../src/shared/review-notes'
import type { Session } from '../../src/shared/session'
import type { PaneId } from '../../src/shared/pane'

/** Eine ausdrücklich gewählte Browser-Fixture. Weder Dateizugriffe noch CLI oder Netz. */
export function sampleHandoff(
  fake: FakeTransport,
  saveNote: (change: ReviewChange) => ReviewSaved,
  started: (session: Session) => void
) {
  const { preview, newSession } = contract
  const versions = new Map<string, { entry: LocalVersion; text: string }>()
  const slots = new Map<PaneId, string>()
  const updated = new Map<string, string>()
  const name = 'Simulierte Überarbeitung'
  const hash = 'simulated-v2'
  let pending = false

  fake.answer(newSession.start, ({ request }) => {
    if (!request?.prompt)
      return { ok: false as const, failure: { kind: 'cli-failed' as const, message: 'Testauftrag fehlt' } }
    pending = true
    const sessionId = sid('review-simulation')
    started({
      id: sessionId,
      title: name,
      status: 'free',
      cwd: '/beispiel/nordlicht',
      lastActivity: Date.now(),
      archived: false,
      location: 'background',
      origin: 'app'
    })
    return { ok: true as const, sessionId }
  })

  function revise(entry: LocalVersion, base: string) {
    pending = false
    const text = base.replace('jede Probe lokal', 'jede Probe mit Uhrzeit lokal')
    updated.set(entry.path, text)
    for (const item of entry.notes ?? [])
      saveNote({ action: 'status', id: item.id, version: item.version, status: 'review' })
    for (const [slot, path] of slots) {
      if (path !== entry.path) continue
      fake.emit(preview.update, { slot, path, preview: { kind: 'text', text, hash, truncated: false } })
    }
  }

  function history(input: HistoryAction): HistoryReply {
    const { path } = input
    const entries = () => [...versions.values()].map((item) => item.entry).filter((entry) => entry.path === path)
    if (input.action === 'list') return { entries: entries() }
    if (input.action === 'open') {
      const stored = versions.get(input.id)
      return stored?.entry.path === path ? { entries: entries(), text: stored.text } : { reason: 'missing' }
    }
    if (input.action !== 'checkpoint') return { reason: 'unavailable' }
    const { kind, text, notes } = input
    const old = entries().find((item) => item.kind === kind)
    if (input.expected !== undefined && input.expected !== (old?.id ?? null)) return { reason: 'missing' }
    if (old) versions.delete(old.id)
    const entry: LocalVersion = {
      path,
      id: crypto.randomUUID(),
      kind,
      at: Date.now(),
      bytes: new TextEncoder().encode(text).length,
      name: null,
      ...(notes ? { notes } : {})
    }
    versions.set(entry.id, { entry, text })
    if (kind === 'handoff' && pending) revise(entry, text)
    return { entries: entries() }
  }
  fake.answer(preview.markdownHistory, history)
  fake.answer(preview.markdownCurrent, ({ path, expectedHash }) => updated.has(path) && expectedHash === hash)
  function previewFor(slot: PaneId, path: string | undefined) {
    if (!path) {
      slots.delete(slot)
      return
    }
    slots.set(slot, path)
    const text = updated.get(path)
    return text === undefined ? undefined : { kind: 'text' as const, text, hash, truncated: false }
  }
  return {
    previewFor,
    nativeReviewSent() {
      pending = true
    }
  }
}
