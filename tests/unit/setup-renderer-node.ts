/**
 * Vor jeder Testdatei im Projekt `renderer-node`, das ohne Isolation läuft (technik/249): Die Dateien eines Workers
 * teilen sich die geladenen Module. Damit eine Datei sieht, was sie mit eigenem Worker sähe, setzt diese Datei den
 * Zustand auf Modulebene zurück, den die Tests sonst erben würden: eine frische Fake-API (wie früher je Datei), Deutsch,
 * keine aktive Pinia; nach der Datei echte Uhr, Globals und Umgebungsvariablen. Vitest lädt sie vor jeder Testdatei
 * neu und stellt Spione danach selbst zurück.
 */
import { readFileSync } from 'node:fs'
import { afterAll, expect, vi } from 'vitest'

// Eine Datei mit `vi.mock` braucht frische Module: Davor geladene hingen noch am echten Modul, und danach blieben ihre
// Attrappen im Speicher, sodass die nächste Datei sie bekäme. Die übrigen Dateien teilen sich ihre Module.
const mocksModules = /\bvi\.(doMock|mock)\(/.test(readFileSync(expect.getState().testPath ?? '', 'utf8'))
if (mocksModules) vi.resetModules()

const [{ useFakeApi }, { createFakeApi }, { setLanguage }, { setActivePinia }] = await Promise.all([
  import('./api-module'),
  import('./fake-api'),
  import('../../src/renderer/src/composables/use-i18n'),
  import('pinia')
])
useFakeApi(createFakeApi())
setLanguage('de')
setActivePinia(undefined)

afterAll(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
  if (mocksModules) vi.resetModules()
})
