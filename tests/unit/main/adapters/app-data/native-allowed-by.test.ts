// Welches Gerät „Alles erlauben“ einschaltete (remote-control/368), in einer eigenen Datei: Die Verlaufsdatei bleibt lesbar.
import { expect, it, vi } from 'vitest'
import { allowedByFile } from '@src/main/adapters/app-data/native-allowed-by'
import { APP_FILES } from '@src/main/ports/app-data'
import type { NativeEntry } from '@src/main/ports/native-history'
import { memoryAppData } from '@tests/fakes/app-data'

const chat = (fields: Partial<NativeEntry>): NativeEntry =>
  ({ conversation: { snapshot: { sessionId: 'eins' }, history: [] }, ...fields }) as never

it('trägt das Gerät nur ein, solange „Alles erlauben“ gilt', () => {
  const { appData } = memoryAppData()
  expect(allowedByFile(appData).save([chat({ allowsAll: true, allowedBy: 'telefon' })])).toEqual({ value: true })
  const [on, off] = [chat({ allowsAll: true }), chat({})]
  allowedByFile(appData).restore([on, off])
  expect(on.allowedBy).toBe('telefon')
  expect(off).not.toHaveProperty('allowedBy')
})

it('schreibt nur bei einer Änderung und meldet, wenn es nicht ging', () => {
  const { appData } = memoryAppData()
  const update = vi.fn(appData.update)
  const file = allowedByFile({ ...appData, update })
  file.restore([])
  file.save([chat({})])
  expect(update).not.toHaveBeenCalled()
  file.save([chat({ allowsAll: true, allowedBy: 'telefon' })])
  file.save([chat({ allowsAll: true, allowedBy: 'telefon' })])
  expect(update).toHaveBeenCalledOnce()
  update.mockReturnValue({ ok: false, reason: 'io' })
  expect(file.save([chat({})])).toEqual({ reason: 'storage' })
})

it('lässt eine unlesbare Datei außer Acht', () => {
  const { appData } = memoryAppData()
  appData.update(APP_FILES.nativeAllowedBy, () => ({ format: 1, sessions: { eins: 7 } }))
  const entry = chat({ allowsAll: true })
  allowedByFile(appData).restore([entry])
  expect(entry).not.toHaveProperty('allowedBy')
})
