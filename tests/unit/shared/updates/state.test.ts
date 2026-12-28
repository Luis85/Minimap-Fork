import { expect, it } from 'vitest'
import { transition } from '@src/shared/updates/state'
import type { UpdateState } from '@src/shared/updates/types'
import { release } from '@tests/fakes/updater'

it('erlaubt nur die Folge Prüfung, verfügbare Version, Download und Installation', () => {
  const idle: UpdateState = { status: 'idle', checked: false }
  const checking = transition(idle, { type: 'check' })
  expect(transition(checking, { type: 'current' })).toEqual({ status: 'idle', checked: true })
  const available = transition(checking, { type: 'found', release })
  const loading = transition(available, { type: 'download' })
  const ready = transition(loading, { type: 'downloaded' })
  expect([checking, available, loading, ready].map((s) => s.status)).toEqual([
    'checking',
    'available',
    'downloading',
    'ready'
  ])
  for (const state of [idle, checking, available, ready]) expect(transition(state, { type: 'downloaded' })).toBe(state)
  expect(transition(ready, { type: 'check' })).toBe(ready)
  expect(transition({ status: 'off' }, { type: 'check' })).toEqual({ status: 'off' })
})

it('lässt nach Fehler oder Hinweis erneut prüfen, aber nicht installieren', () => {
  const checking: UpdateState = { status: 'checking' }
  const notice = transition(checking, { type: 'found', release: { ...release, mode: 'notice' } })
  const failure = transition(checking, { type: 'failed', reason: 'offline', manual: false })
  expect(notice.status).toBe('notice')
  expect(failure.status).toBe('failed')
  for (const state of [failure, notice]) {
    expect(transition(state, { type: 'download' })).toBe(state)
    expect(transition(state, { type: 'check' })).toEqual(checking)
  }
})
