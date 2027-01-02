/** Auch wenn das Fenster nach dem Start verschwindet, räumt der Kern nur die übergebene Fassung ab. */
import { expect, it, vi, onTestFinished } from 'vitest'
import { withNativeDrafts } from '@src/main/adapters/app-data/native-drafts'
import { storedFile } from '@src/main/adapters/app-data/call-files'
import { APP_FILES } from '@src/main/ports/app-data'
import { absolutePath } from '@src/shared/brands'
import { testNativeSessions } from '@tests/fakes/native-registry'
import { testSessionRegister } from '@tests/fakes/session-service'
import { fakeNativeFolders } from '@tests/fakes/native-folders'
import { fakeNativeProvider } from '@tests/fakes/native-agent-provider'
import { memoryAppData } from '@tests/fakes/app-data'
import { memoryHistory } from '@tests/fakes/native-history'

it.each(['PR', 'erneut', 'geändert'])('löscht nach Start nur die bestätigte Fassung (%s)', async (mode) => {
  const { appData } = memoryAppData()
  const service = testSessionRegister(storedFile(appData, APP_FILES.sessionRegister), { error: vi.fn() })
  const history = withNativeDrafts(memoryHistory(appData), appData)
  const sessions = testNativeSessions(
    history,
    fakeNativeProvider('complete'),
    fakeNativeFolders(),
    undefined,
    undefined,
    service.ownership,
    [],
    { sessionRegister: service }
  )
  onTestFinished(() => sessions.dispose())
  const root = absolutePath('/repo')
  const composer = 'pr:5'
  const draft = { text: 'Test', revision: 'A', quote: '', items: [], references: [] }
  expect(sessions.composerDraft(root, composer, { previous: null, draft })).toEqual({ value: draft })
  const request = mode === 'erneut' ? { composer, restore: true } : { composer, revision: draft.revision }
  const opened = await sessions.open(root, undefined, undefined, undefined, undefined, request)
  if ('reason' in opened) throw Error(opened.reason)
  const { sessionId } = opened.value.snapshot
  const found = sessions.find(root, sessionId)
  if ('reason' in found) throw Error(found.reason)
  if (mode === 'erneut') {
    expect(service.commands.markFirst(sessionId)).toBe(true)
    found.value.entry.conversation.history.push({ commandId: 'abgerissen', prompt: 'Test', references: [], events: [] })
  }
  const newer = { ...draft, revision: 'B', text: 'noch nicht gesendet' }
  if (mode === 'geändert')
    expect(sessions.composerDraft(root, composer, { previous: 'A', draft: newer })).toEqual({ value: newer })
  const clear = vi.spyOn(history.drafts!, 'clear')
  const send = (commandId: string) =>
    found.value.start({
      commandId,
      sessionId,
      prompt: 'Test',
      references: [],
      options: { profile: 'read-only', model: 'm', effort: null }
    })
  expect(await send('jetzt')).toHaveProperty('value')
  expect(await send('weiter')).toHaveProperty('value')
  expect(clear).toHaveBeenCalledOnce()
  expect(sessions.composerDraft(root, composer)).toEqual({ value: mode === 'geändert' ? newer : null })
})
