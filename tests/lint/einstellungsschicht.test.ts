/**
 * Dateinamen und Fassungen der Einstellungsschicht kennt nur ihr Adapter (app-rahmen/118); auf dem Weg dorthin nur der
 * Port, und den hält nur die Schicht: So gilt für jeden Schreiber, was sie über Rechte sagt (app-rahmen/119). Die Dateien im Profil benennt `APP_FILES`, dass Fachmodule sie nicht anfassen, prüft auch `profilzugriffe.test.ts`.
 */
import { expect, it } from 'vitest'
import { sources } from './quellen'

const ADAPTER = 'src/main/adapters/app-data/setting-values.ts'

const NAMES =
  /APP_FILES\.(?:settingValues|folderSettings)\b|setting-values\.json|folder-settings\.json|\$version|\$replaced|\$moved/
const IMPORT = /from '[^']*adapters\/app-data\/setting-values'|from '\.\/setting-values'/

const PORT = /from '[^']*ports\/setting-values'/
const LAYER = 'src/main/settings/layer.ts'

/** Die Liste aller Dateien im Profil. */
const LIST = 'src/main/ports/app-data.ts'
/** Den Adapter wählt nur der Zusammenbau, der App oder des Profils. */
const ASSEMBLY = /^src\/main\/(?:app\/|adapters\/app-data\/profile\.ts$)/

const code = (text: string) => text.replace(/^\s*(?:\/\/|\/\*|\*).*$/gm, '')
const filesWith = (pattern: RegExp) => sources.filter(({ text }) => pattern.test(code(text))).map(({ file }) => file)

it('nennt Dateien und Fassungen der Einstellungsschicht nur im Adapter', () => {
  expect(filesWith(NAMES).sort()).toEqual([ADAPTER, LIST])
})

it('importiert den Adapter höchstens im Zusammenbau', () => {
  expect(filesWith(IMPORT).filter((file) => !ASSEMBLY.test(file))).toEqual([])
})

it('gibt den Port nur der Schicht: Niemand schreibt an ihrer Prüfung der Rechte vorbei', () => {
  expect(filesWith(PORT).sort()).toEqual([ADAPTER, LAYER])
})

// app-rahmen/123: Wer den Schlüsselbund hält, könnte einen Wert herausgeben oder an der Schicht vorbei setzen.
it('nennt die Datei des Schlüsselbunds nur im Adapter und gibt den Port nur der Schicht und dem Umzug', () => {
  const adapter = 'src/main/adapters/app-data/secret-store.ts'
  const settings = ['layer', 'secret-move', 'secrets'].map((name) => `src/main/settings/${name}.ts`)
  expect(filesWith(/APP_FILES\.secrets\b|(?<!\w)secrets\.json/).sort()).toEqual([adapter, LIST])
  expect(filesWith(/from '[^']*ports\/secret-store'/).sort()).toEqual([adapter, ...settings])
})

it('öffnet kein Geheimnis in einer Tür: weder im Fenstervertrag noch in der API für Agenten', () => {
  const doors = /^src\/(?:main\/(?:ipc|agent-api|mcp-endpoint|adapters)|preload|renderer|extension-host)\//
  expect(filesWith(/\bopenSecret\b/).filter((file) => doors.test(file))).toEqual([])
})

// app-rahmen/133: Setzen darf nur der Besitzer. Das Tor speichert allein `agentApiAccess`, das Fenster kommt mit seiner
// eigenen Verbindung; wer sonst einen der Wege riefe, gäbe sich selbst Rechte.
it('ruft die Wege, auf denen sich Rechte ändern, nur an ihrer einen Stelle', () => {
  const settings = 'src/main/settings/settings.ts'
  expect(filesWith(/\bsetAtGate\b/).sort()).toEqual(['src/main/app/access-parts.ts', settings])
  expect(filesWith(/\bfromWindow\b/).filter((file) => file.startsWith('src/main/')).sort()).toEqual(['src/main/ipc/routes/settings.ts', settings]) // prettier-ignore
  expect(filesWith(/\bsetNow\b/).filter((file) => !file.startsWith('src/main/settings/'))).toEqual([])
  expect(filesWith(/kind: 'gate' }/)).toEqual([settings])
})

it('öffnet die MCP-Server mit ihren Variablen im Klartext nur für die Schleife von Ollama', () => {
  expect(filesWith(/\bollamaServers\(/)).toEqual(['src/main/app/host-parts.ts'])
})
