import * as v from 'valibot'
import { contract } from '../../src/shared/contract'
import { storedLayout } from '../../src/shared/contract/stored-layout'
import { conversation } from '../../src/shared/contract/native'
import { settingDefaults } from '../../src/shared/settings'
import type { FakeTransport } from '../support/fake-transport'

/** Eine App-Daten-Ablage im Testfenster überlebt den Neuaufbau der Seite. */
export function mixedSessions(fake: FakeTransport) {
  const { native, app, newSession, settings } = contract
  const { answer, emit } = fake
  const cwd = '/beispiel/nordlicht'
  const value = v.parse(conversation, {
    snapshot: {
      phase: 'free',
      sequence: 0,
      lastRun: null,
      providerId: sessionStorage.getItem('provider') ?? 'codex',
      accountId: 'local',
      threadId: 'demo',
      sessionId: 'aa34714f-80e9-4cec-9f7b-8c5c6e48b71e'
    },
    history: []
  })
  const id = value.snapshot.sessionId
  let revision = 0
  function overview() {
    const title = sessionStorage.getItem('agent')
    return {
      revision: ++revision,
      sessions: title
        ? [
            {
              id,
              title,
              cwd,
              kind: 'native' as const,
              providerId: value.snapshot.providerId,
              archived: false,
              status: 'free' as const,
              location: 'app' as const,
              lastActivity: 1,
              model: value.snapshot.providerId === 'claude' ? 'claude-demo' : 'demo'
            }
          ]
        : []
    }
  }
  let claudeSignedIn = false
  answer(native.connection, (provider) => {
    if (provider === 'claude' && !claudeSignedIn) {
      claudeSignedIn = true
      return { state: 'sign-in-required', subscription: false, reason: 'signed-out' }
    }
    return { state: 'ready', subscription: true, accountId: value.snapshot.accountId }
  })
  answer(native.capabilities, (provider) => ({
    value: {
      version: '1',
      features:
        provider === 'claude'
          ? { stream: 'confirmed', 'no-tools': 'confirmed' }
          : {
              stream: 'confirmed',
              sandbox: 'confirmed',
              'file-approval': 'confirmed',
              'command-approval': 'confirmed'
            },
      models:
        provider === 'claude'
          ? [{ id: 'claude-demo', defaultEffort: null, efforts: [] }]
          : [
              { id: 'demo', defaultEffort: null, efforts: [] },
              { id: 'review', defaultEffort: null, efforts: [] }
            ],
      profiles: provider === 'claude' ? ['read-only'] : ['read-only', 'approval']
    }
  }))
  answer(native.overview, overview)
  answer(native.folders, () => ({ value: [{ key: 'root', path: cwd, busy: false }] }))
  answer(native.open, (input) => {
    const id = typeof input === 'string' ? input : input.providerId
    value.snapshot.providerId = id
    sessionStorage.setItem('provider', id)
    return { value }
  })
  answer(native.rename, ({ name }) => {
    sessionStorage.setItem('agent', name)
    emit(native.overviewChanged, overview())
    return { value: true }
  })
  answer(native.snapshot, () => ({ value }))
  answer(newSession.worktreeForm, () => ({ unavailable: 'no-git', bases: [], dirty: false, short: 'x' }))
  answer(settings.all, () => ({
    ...settingDefaults(),
    preferredSessionKind: sessionStorage.getItem('kind') === 'native' ? 'native' : 'terminal'
  }))
  answer(settings.set, (change) => {
    if (change.key === 'preferredSessionKind') sessionStorage.setItem('kind', change.value)
  })
  answer(app.layout, () => {
    const read = v.safeParse(storedLayout, JSON.parse(sessionStorage.getItem('layout') ?? 'null'))
    return read.success ? { layout: read.output, missing: [] } : null
  })
  answer(app.setLayout, (input) => {
    sessionStorage.setItem('layout', JSON.stringify(input && 'layout' in input ? input.layout : input))
    return 'stored'
  })
}
