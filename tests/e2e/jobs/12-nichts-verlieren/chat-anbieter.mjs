/** Codex für den Chat mit Dateiverweisen wählen und nach dem Test die Vorgabe der Testumgebung wiederherstellen. */
import { expect, inPage } from '../../support/harness.mjs'
import {
  group,
  outlineEntry,
  selectNamed,
  settingsButton,
  useStartState
} from '../16-minimap-einstellen/ausgangslage.mjs'

export function useChatProvider() {
  useStartState()
  return async function chooseCodex() {
    await settingsButton().click()
    await outlineEntry('Anbieter').click()
    const primary = selectNamed('Standard-Anbieter\\s*Alle Ordner', group('Anbieter / Vorgaben'))
    await primary.selectOption({ label: 'Codex · Chat' })
    await expect
      .poll(() => inPage(() => window.minimap.providers.preferences()))
      .toMatchObject({
        value: { primary: { instanceId: 'codex', kind: 'native' } }
      })
  }
}
