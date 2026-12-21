// Job 16 „Minimap einstellen“, Use Case 5 (job.md, erweiterungen/36). Echt sind die Liste der Erweiterungen, die
// Routen des Design-Studios im Hauptprozess (`switchMainPlugins`) und der Rahmen des Fensters: Ribbon-Bereich, Seite
// und Knopf „Idee ausarbeiten“ gehen mit dem Schalter, ohne Neustart. Beiträge im Einzelnen prüfen
// tests/unit/renderer/src/plugins/design-studio.node.test.ts, die Tabs tests/unit/renderer/src/stores/
// browser-tabs.studio-off.test.ts und die Reiter tests/unit/renderer/src/components/studio/StudioPanel.tabs.test.ts.
// Die Rückfrage bei laufender Übergabe prüft tests/unit/main/ipc/plugins/design-studio.test.ts (`running`).
import { byRole, expect, page, test } from '../../support/harness.mjs'
import { nordlicht } from '../../support/nordlicht.mjs'
import { group, outlineEntry, settingsButton, useStartState } from './ausgangslage.mjs'

/** Der Schalter des Design-Studios; sein Name trägt dahinter die Kennung. */
const studioSwitch = () => byRole('checkbox', /^Design-Studio/, group('Erweiterungen'))
/** Der Bereich „Studio“ im Ribbon; sein Name trägt den Zähler. */
const studioArea = () => byRole('button', /^Studio(,|$)/, byRole('navigation', 'Bereiche'))
/** „Idee ausarbeiten“ in der Titelleiste öffnet das Interview im Studio. */
const interviewButton = () => byRole('button', 'Idee ausarbeiten', page().getByRole('banner'))

nordlicht(({ openProject }) => {
  test.describe('Minimap einstellen › Das Design-Studio abschalten', () => {
    useStartState()

    // 1. Umgebung Nordlicht öffnen → „Studio“ im Ribbon und „Idee ausarbeiten“ in der Titelleiste.
    // 2. „Einstellungen“, „Erweiterungen“, das Design-Studio abhaken → „aus“; „Studio“ fehlt im Ribbon,
    //    „Idee ausarbeiten“ in der Titelleiste.
    // 3. Das Design-Studio anhaken → „an“; „Studio“ und „Idee ausarbeiten“ sind zurück.
    // 4. „Studio“ im Ribbon → die Liste „Prototypen“ in der Seitenleiste.
    test('Abschalten nimmt Bereich und Knöpfe des Studios ohne Neustart weg, Einschalten bringt sie zurück', async () => {
      await test.step('Das Studio ist an', async () => {
        await openProject()
        await expect(studioArea()).toBeVisible()
        await expect(interviewButton()).toBeVisible()
      })

      await test.step('Das Design-Studio abhaken', async () => {
        await settingsButton().click()
        await outlineEntry('Erweiterungen').click()
        await expect(studioSwitch()).toBeChecked()
        await studioSwitch().click()
        await expect(studioSwitch()).not.toBeChecked()
        await expect(studioSwitch()).toHaveAccessibleDescription('aus')
        await expect(studioArea()).toHaveCount(0)
        await expect(interviewButton()).toHaveCount(0)
      })

      await test.step('Das Design-Studio anhaken', async () => {
        await studioSwitch().click()
        await expect(studioSwitch()).toBeChecked()
        await expect(studioSwitch()).toHaveAccessibleDescription('an')
        await expect(studioArea()).toBeVisible()
        await expect(interviewButton()).toBeVisible()
      })

      await test.step('„Studio“ im Ribbon zeigt die Prototypen', async () => {
        await studioArea().click()
        await expect(byRole('heading', 'Prototypen', byRole('complementary', 'Seitenleiste'))).toBeVisible()
      })
    })
  })
})
