/** Ob ein Wert aus der Datei kam (agenten-zugriff/45): Sonst hielte der Abgleich die Vorgabe für das, was gespeichert war. */
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, it, onTestFinished, vi } from 'vitest'
import { createAppData } from '@src/main/adapters/app-data'
import { jsonSettings } from '@src/main/adapters/app-data/settings'
import { createSettings } from '@src/main/settings'

function opened(stored: string | undefined) {
  const folder = mkdtempSync(join(tmpdir(), 'minimap-einstellungen-'))
  onTestFinished(() => rmSync(folder, { recursive: true, force: true }))
  if (stored !== undefined) writeFileSync(join(folder, 'settings.json'), stored)
  const store = jsonSettings(createAppData((name) => join(folder, name)))
  return createSettings({ store, broadcast: vi.fn(), log: { error: vi.fn(), info: vi.fn() } })
}

it.each([
  ['keine Datei', undefined, true],
  ['ein gültiger Wert', '{"agentApiAccess":{"/u":{"client:a":"see"}}}', true],
  ['kein Wert', '{}', true],
  // Ein einzelner ungültiger Eintrag gilt nicht mehr: Das ist für den Abgleich eine Änderung wie jede andere.
  ['eine unbekannte Stufe', '{"agentApiAccess":{"/u":{"client:a":"alles"}}}', true],
  ['ein ungültiger Wert', '{"agentApiAccess":5}', false],
  ['eine kaputte Datei', '{"agentApi', false]
])('%s', (_case, stored, expected) => {
  expect(opened(stored).readAsStored('agentApiAccess')).toBe(expected)
})
