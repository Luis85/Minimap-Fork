// Job 16 „Minimap einstellen“, Use Case 6 (job.md, erweiterungen/11). Echt sind die Dateien der Erweiterung im
// Ordner Nordlicht (`.minimap/extensions/team-notizen/`), der Hash des Hauptprozesses über ihren Inhalt und das
// gespeicherte Vertrauen in `extension-trust.json` der Nutzerdaten über einen Neustart, und das Renderer-Bündel, das
// als Nutzer (`owner`) das Tor der Agenten-API fragt (agenten-zugriff/43). Dialog, Marken, Fokus und
// Zurücknehmen prüfen tests/unit/renderer/src/components/extensions/ExtensionTrustDialog.test.ts,
// tests/unit/renderer/src/stores/extension-trust.node.test.ts und tests/unit/main/ipc/plugins/extension-trust.platform.test.ts.
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { byRole, e2eRoot, expect, restartApp, test } from '../../support/harness.mjs'
import { projectName } from '../../fixtures/fixtures.mjs'
import { nordlicht } from '../../support/nordlicht.mjs'
import { host } from '../../support/driver.mjs'
import { project } from '../../support/shared.mjs'
import { group, outlineEntry, settingsButton, useStartState } from './ausgangslage.mjs'

const extension = join(project, '.minimap', 'extensions', 'team-notizen')
const trustFile = join(e2eRoot, 'profile', 'extension-trust.json')

const manifest = {
  id: 'team-notizen',
  name: 'Team-Notizen',
  version: '1.0.0',
  minAppVersion: '0.1.0',
  renderer: 'dist/renderer.js',
  contributes: {
    commands: { ansicht: { title: 'look', menu: 'view' } },
    status: { words: ['seen', 'refused'] }
  },
  messages: {
    en: { look: 'Ask for the view', seen: 'view seen', refused: 'view refused' },
    de: { look: 'Ansicht fragen', seen: 'Ansicht gesehen', refused: 'Ansicht verweigert' }
  }
}

/** Ein Bündel mit einem Befehl, der über den Vertrag des Fensters die Operation `view.show` ruft; `mark` ändert nur den Hash. */
const bundle = (mark) => `export const mark = ${JSON.stringify(mark)}
export default {
  commands: {
    ansicht: async (context) => {
      const answer = await window.minimap.view.show({})
      const seen = answer.ok && answer.value.environment === ${JSON.stringify(project)}
      context.api.status.set(seen ? 'seen' : 'refused')
    }
  }
}
`

/** Der Befehl der Erweiterung im Menü „Ansicht“; `undefined` heißt: Es gibt ihn nicht. */
const menuEntry = () => host.menu.checked('team-notizen.ansicht')

/** Legt die Erweiterung in den Ordner, mit `code` als Renderer-Bündel. */
async function placeExtension(code) {
  await mkdir(join(extension, 'dist'), { recursive: true })
  await writeFile(join(extension, 'extension.json'), JSON.stringify(manifest))
  await writeFile(join(extension, 'dist', 'renderer.js'), code)
}

/**
 * Die vertrauten Hashes je Ordner, wie Minimap sie gespeichert hat. Ohne `version`: Die trägt jede Datei der
 * Nutzerdaten (Port `AppData`), sie ist kein Ordner.
 */
const storedTrust = async () =>
  Object.fromEntries(
    Object.entries(JSON.parse(await readFile(trustFile, 'utf8').catch(() => '{}'))).filter(([key]) => key !== 'version')
  )

const question = (title) => byRole('alertdialog', title)
const firstTitle = 'Erweiterungen aus „Nordlicht“ vertrauen?'
const againTitle = 'Geänderte Erweiterungen vertrauen?'
// ohne Namen: Die Zeile der Liste hat keine Rolle mit Namen; sie trägt die Kennung als `data-extension`.
const row = () => group('Erweiterungen').locator('[data-origin="folder"] [data-extension="team-notizen"]')

nordlicht(({ openProject }) => {
  test.describe('Minimap einstellen › Erweiterungen eines Ordners vertrauen', () => {
    useStartState()
    test.beforeEach(() => placeExtension(bundle('erste Fassung')))
    test.afterEach(async () => {
      await rm(join(project, '.minimap', 'extensions'), { recursive: true, force: true })
      await rm(trustFile, { force: true })
    })

    // 1. Nordlicht mit einer Erweiterung unter .minimap/extensions/ öffnen → die Vertrauensfrage nennt den Ordner und die Erweiterung, der Fokus steht auf „Nicht starten“; ihr Befehl fehlt im Menü.
    // 2. „Vertrauen und starten“ → die Frage ist zu; die Nutzerdaten halten den Hash der Erweiterung für Nordlicht.
    // 3. „Ansicht › Ansicht fragen“ → ihr Bündel lädt, fragt über das Fenster nach der Ansicht, in der Statusleiste steht „Ansicht gesehen“.
    // 4. „Einstellungen“, „Erweiterungen“ → Team-Notizen steht unter „Aus diesem Ordner“ als „an“.
    // 5. Das Bündel der Erweiterung ändern, Minimap neu starten, Nordlicht öffnen → die Frage kommt erneut, mit „geändert“.
    // 6. Esc → die Frage ist zu; in den Einstellungen steht Team-Notizen als „nicht vertraut“, ihr Befehl fehlt im Menü.
    test('Die Frage kommt beim ersten Öffnen und nach einer Änderung erneut; erst nach dem Vertrauen ist sie an', async () => {
      await test.step('Nordlicht öffnen: die Vertrauensfrage', async () => {
        await openProject()
        await expect(question(firstTitle)).toBeVisible()
        await expect(question(firstTitle)).toContainText('Team-Notizen')
        await expect(byRole('button', /^Nicht starten/, question(firstTitle))).toBeFocused()
        expect(await menuEntry()).toBeUndefined()
      })

      await test.step('„Vertrauen und starten“', async () => {
        await byRole('button', 'Vertrauen und starten', question(firstTitle)).click()
        await expect(question(firstTitle)).toBeHidden()
        await expect
          .poll(async () => Object.values(await storedTrust()).map((hashes) => Object.keys(hashes)))
          .toEqual([['team-notizen']])
      })

      await test.step('Ihr Bündel fragt als Nutzer nach der Ansicht und bekommt sie', async () => {
        await expect.poll(menuEntry).toBe(false)
        await host.menu.clickId('team-notizen.ansicht', { window: projectName })
        await expect(byRole('button', 'Ansicht gesehen')).toBeVisible()
      })

      await test.step('In den Einstellungen an', async () => {
        await settingsButton().click()
        await outlineEntry('Erweiterungen').click()
        await expect(row()).toContainText('an')
        await expect(row()).not.toContainText('nicht vertraut')
      })

      await test.step('Nach einer Änderung und einem Neustart fragt Minimap erneut', async () => {
        await placeExtension(bundle('geändert'))
        await restartApp()
        await openProject()
        await expect(question(againTitle)).toBeVisible()
        await expect(question(againTitle)).toContainText('geändert')
      })

      await test.step('Esc: nicht vertraut', async () => {
        await byRole('button', /^Nicht starten/, question(againTitle)).press('Escape')
        await expect(question(againTitle)).toBeHidden()
        await settingsButton().click()
        await outlineEntry('Erweiterungen').click()
        await expect(row()).toContainText('nicht vertraut')
        expect(await menuEntry()).toBeUndefined()
      })
    })
  })
})
