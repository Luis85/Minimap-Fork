// Welches Gerät „Alles erlauben“ einschaltete (remote-control/368): im alten Bestand eine eigene Datei, danach am Chat.
import { expect, it } from 'vitest'
import { APP_FILES } from '@src/main/ports/app-data'
import { restoreAllowedBy } from '@src/main/adapters/app-data/native-allowed-by'
import { nativeAppData } from '@tests/fakes/native-app-data'
import { memoryHistory } from '@tests/fakes/native-history'
import { chat } from './native-history.testutil'

function moved(devices: unknown) {
  const data = nativeAppData()
  const entries = [{ ...chat(0, 1), allowsAll: true as const }, chat(1, 1)]
  data.update(APP_FILES.nativeSessions, () => ({ format: 1, entries }))
  data.update(APP_FILES.nativeAllowedBy, () => ({ format: 1, sessions: devices }))
  memoryHistory(data).load()
  // Gelesen aus den neuen Dateien: Die alte zählt nicht mehr.
  data.update(APP_FILES.nativeAllowedBy, () => ({ format: 1, sessions: {} }))
  const read = memoryHistory(data).load()
  if ('reason' in read) throw Error(read.reason)
  return entries.map(({ conversation }) =>
    read.value.find((one) => one.conversation.snapshot.sessionId === conversation.snapshot.sessionId)
  )
}
const [first, second] = [chat(0, 1), chat(1, 1)].map(({ conversation }) => conversation.snapshot.sessionId)

it('zieht mit um, aber nur, solange „Alles erlauben“ gilt', () => {
  const [on, off] = moved({ [first!]: 'telefon', [second!]: 'telefon' })
  expect(on?.allowedBy).toBe('telefon')
  expect(off).toBeDefined()
  expect(off).not.toHaveProperty('allowedBy')
})

it('lässt keine Erlaubnis gelten, wenn die Datei unlesbar ist: Der Chat fragt wieder', () => {
  const [on, off] = moved({ [first!]: 7 })
  expect(on).toBeDefined()
  expect(on).not.toHaveProperty('allowsAll')
  expect(on).not.toHaveProperty('allowedBy')
  expect(off).toBeDefined()
})

it('lässt sie ebenso wenig gelten, wenn die Datei sich nicht lesen lässt', () => {
  const entry = { ...chat(0, 1), allowsAll: true as const }
  restoreAllowedBy({ read: () => ({ ok: false, reason: 'io' }) }, [entry])
  expect(entry).not.toHaveProperty('allowsAll')
})

it('hält sie ohne Datei für am Rechner gegeben', () => {
  const entry = { ...chat(0, 1), allowsAll: true as const }
  restoreAllowedBy({ read: () => ({ ok: true, value: undefined }) }, [entry])
  expect(entry).toMatchObject({ allowsAll: true })
  expect(entry).not.toHaveProperty('allowedBy')
})
