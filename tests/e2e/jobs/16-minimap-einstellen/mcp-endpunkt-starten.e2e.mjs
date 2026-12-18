// Job 16 „Minimap einstellen“, Use Case 8 (job.md, mcp-server/07): den MCP-Endpunkt in der Gruppe „MCP-Server“
// starten und stoppen. Echt sind der Hauptprozess, der auf `127.0.0.1` bindet und wieder freigibt, der Port aus
// `settings.json` über IPC und der Zustand, den der Hauptprozess allen Fenstern meldet. Der Port ist ein freier des
// Systems, damit parallele Teile nicht auf denselben treffen; er geht über das Feld der Gruppe, das nur gestoppt
// änderbar ist (Q26). Zustände, Token, Server und Aufrufe prüfen
// tests/unit/renderer/src/components/mcp-server/McpEndpoint.test.ts, SettingsMcpServer.test.ts und
// tests/unit/renderer/src/components/settings/SettingsMcpServerGroup.test.ts.
import { createConnection, createServer } from 'node:net'
import { byRole, expect, inPage, test } from '../../support/harness.mjs'
import { nordlicht } from '../../support/nordlicht.mjs'
import { setSettings } from '../../support/start-state.mjs'
import { group, outlineEntry, settingsButton, useStartState } from './ausgangslage.mjs'

/** Der Abschnitt „Endpunkt“ der Gruppe „MCP-Server“. */
const endpoint = () => byRole('region', 'Endpunkt', group('MCP-Server'))
/** Der Zustand als Wort; der Abschnitt hat nur diesen einen Status, solange der Port gültig ist. */
const state = () => endpoint().getByRole('status')

/** Ein Port, den das System gerade frei gibt. */
function freePort() {
  return new Promise((resolve, reject) => {
    const server = createServer()
    server.once('error', reject)
    server.listen(0, '127.0.0.1', () => {
      const address = server.address()
      const port = typeof address === 'object' && address ? address.port : 0
      server.close(() => resolve(port))
    })
  })
}

/** Ob auf dem Port jemand annimmt: die Grenze, an der ein Client den Endpunkt erreicht. */
function accepts(port) {
  return new Promise((resolve) => {
    const socket = createConnection({ host: '127.0.0.1', port })
    socket.once('connect', () => {
      socket.destroy()
      resolve(true)
    })
    socket.once('error', () => resolve(false))
  })
}

nordlicht(({ openProject }) => {
  test.describe('Minimap einstellen › Den MCP-Endpunkt starten und stoppen', () => {
    useStartState()
    // Der Endpunkt endet mit der App; zwischen den Journeys stoppt ihn das Fenster, der Port kehrt zur Vorgabe zurück.
    test.afterEach(async () => {
      await inPage(() => window.minimap.mcpEndpoint.stop()).catch(() => undefined)
      await setSettings({ mcpEndpointPort: 47615 }).catch(() => undefined)
    })

    // 1. Umgebung Nordlicht öffnen, „Einstellungen“ im Ribbon, „MCP-Server“ in der Gliederung → die Überschrift „MCP-Server“ hat den Fokus, der Endpunkt steht als „aus“.
    // 2. Einen freien Port ins Feld „Port“ → der Port ist gemerkt, der Zustand bleibt „aus“.
    // 3. „Starten“ → „läuft auf Port n“ mit der Adresse; auf dem Port nimmt der Hauptprozess Verbindungen an.
    // 4. „Stoppen“ → „gestoppt“; der Port ist wieder frei, das Feld wieder änderbar.
    test('Gestartet läuft der Endpunkt auf dem gewählten Port, gestoppt ist der Port wieder frei', async () => {
      const port = await freePort()

      await test.step('Die Gruppe „MCP-Server“ in den Einstellungen', async () => {
        await openProject()
        await settingsButton().click()
        await outlineEntry('MCP-Server').click()
        await expect(byRole('heading', 'MCP-Server')).toBeFocused()
        await expect(state()).toHaveText('aus')
      })

      await test.step('Einen freien Port wählen', async () => {
        const field = byRole('textbox', 'Port', endpoint())
        await field.fill(String(port))
        await field.press('Tab')
        await expect.poll(() => inPage(async () => (await window.minimap.settings.all()).mcpEndpointPort)).toBe(port)
        await expect(state()).toHaveText('aus')
      })

      await test.step('„Starten“: läuft auf dem Port', async () => {
        await byRole('button', 'Starten', endpoint()).click()
        await expect(state()).toHaveText(`läuft auf Port ${port}`)
        await expect(endpoint()).toContainText(`http://127.0.0.1:${port}`)
        await expect(byRole('textbox', 'Port', endpoint())).toBeDisabled()
        await expect.poll(() => accepts(port)).toBe(true)
      })

      await test.step('„Stoppen“: gestoppt, der Port ist frei', async () => {
        await byRole('button', 'Stoppen', endpoint()).click()
        await expect(state()).toHaveText('gestoppt')
        await expect.poll(() => accepts(port)).toBe(false)
        await expect(byRole('textbox', 'Port', endpoint())).toBeEnabled()
      })
    })
  })
})
