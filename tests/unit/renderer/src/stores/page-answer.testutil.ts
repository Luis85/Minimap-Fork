/** Seitenwechsel mit verzögerter Antwort eines oder mehrerer Wächter (oberflaechen-architektur/23). */
import { vi } from 'vitest'
import { deferred } from '@tests/support/deferred'
import { fakeApi, type FakeApi } from '@tests/unit/api-module'
import { leaveWindow, page } from './view.leave.testutil'

export let w: ReturnType<typeof leaveWindow>
export let api: FakeApi

export async function openPage(): Promise<void> {
  api = fakeApi()
  w = leaveWindow()
  await w.view.navigate(page('whiteboards'))
}

/** Jede Anmeldung hat einen eigenen Entwurf und beantwortet die Frage erst auf Zuruf. */
export function guard() {
  const answer = deferred<boolean>()
  const draft = { state: 'alt' }
  const ask = vi.fn(() => answer.promise)
  const protects = () => ({ state: draft.state })
  const off = w.guards.guardPage(ask, protects)
  return { ask, protects, off, draft, yes: () => answer.resolve(true) }
}
