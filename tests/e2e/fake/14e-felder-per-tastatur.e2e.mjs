import { rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { Key, expect, find, findAll, inPage, innerText, keys, test, waitUntil } from '../support/harness.mjs'
import { host } from '../support/driver.mjs'
import { project, goTo, menuOf, chooseInEntryMenu, restoreMenus, expectLive } from '../support/shared.mjs'
import { nordlicht } from '../support/nordlicht.mjs'

nordlicht(({ openProject }) => {
  test.describe('Felder per Tastatur und Ansage (app-rahmen/41)', () => {
    const second = 'tastatur-zwei.md'
    const fileRow = (name) => find(`[role="treeitem"][title="${name}"]`)
    const fields = () => findAll('section.field')
    const activeIndex = () =>
      inPage(() =>
        [...document.querySelectorAll('section.field')].findIndex((field) => field.classList.contains('active'))
      )
    const expectActive = (index) =>
      waitUntil(async () => (await activeIndex()) === index, { timeoutMsg: `Feld ${index + 1} ist nicht aktiv.` })

    /** README.md links (1), die zweite Datei rechts oben (2), darunter ein leeres Feld (3, aktiv). */
    async function openThreeFields() {
      await openProject()
      await fileRow('README.md').click()
      await menuOf(fileRow(second))
      await chooseInEntryMenu('Rechts daneben öffnen')
      await expect(fields()).toHaveCount(2)
      await goTo('splitDown')
      await expect(fields()).toHaveCount(3)
      await expect(find('h1=Leeres Feld')).toBeVisible()
    }

    test.beforeAll(async () => {
      await writeFile(join(project, second), 'zwei')
    })

    test.afterAll(async () => {
      await rm(join(project, second), { force: true })
    })

    // Ein Durchstich über das Menü des Hauptprozesses; Ansage ohne Nachbarn, Session-Status, Vergrößern,
    // Schließen mit Rückfrage und die Teiler prüfen LayoutArea.test.ts und FilePreview.maximized.test.ts (technik/200).
    test('Nachbarfeld in jede Richtung mit Ansage von Nummer, Zahl und Titel; das Kürzel schließt das aktive Feld', async () => {
      await openThreeFields()
      await expectActive(2)
      await expectLive('Feld 3 von 3: Leeres Feld')
      await goTo('paneUp')
      await expectActive(1)
      await expectLive(`Feld 2 von 3: ${second}`)
      await goTo('paneLeft')
      await expectActive(0)
      await expectLive('Feld 1 von 3: README.md')
      await goTo('paneRight')
      await expectActive(1)
      await goTo('paneDown')
      await expectActive(2)
      await expectLive('Feld 3 von 3: Leeres Feld')
      // Die Kopfzeile der Datei nennt Name und Pfad; das aktive Feld trägt Rahmen und Klasse.
      await goTo('paneLeft')
      await expect(find('section.field.active .file-preview h1')).toContainText('README.md', innerText)
      await goTo('closePane')
      await expect(fields()).toHaveCount(2)
    })

    test('das neu aktive Feld wird ins Bild gerollt, wenn der Hauptbereich rollt', async () => {
      await openThreeFields()
      // Weitere Felder rechts, bis die Mindestbreite den Hauptbereich zum Rollen bringt.
      for (let more = 0; more < 4; more += 1) await goTo('splitRight')
      await waitUntil(
        () =>
          inPage(() => {
            const area = document.querySelector('.arrangement')
            return area.scrollWidth > area.clientWidth
          }),
        { timeoutMsg: 'Der Hauptbereich rollt nicht.' }
      )
      const count = await inPage(() => document.querySelectorAll('section.field').length)
      // Ganz nach links: das erste Feld ist das einzige, das man sieht.
      for (let step = 0; step < count; step += 1) await goTo('paneLeft')
      const inView = (index) =>
        inPage((index) => {
          const area = document.querySelector('.arrangement').getBoundingClientRect()
          const field = document.querySelectorAll('section.field')[index].getBoundingClientRect()
          // Ein Feld, das breiter ist als der Ausschnitt, ist im Bild, wenn ein Stück davon zu sehen ist.
          const visible = Math.min(field.right, area.right) - Math.max(field.left, area.left)
          return visible >= Math.min(field.width, 200) - 1
        }, index)
      await waitUntil(() => inView(0), { timeoutMsg: 'Das erste Feld ist nicht im Bild.' })
      // Wieder nach rechts: Jedes Mal, wenn das Nachbarfeld aktiv wird, ist es zu sehen.
      for (let step = 0; step < count; step += 1) {
        await goTo('paneRight')
        const index = await activeIndex()
        await waitUntil(() => inView(index), { timeoutMsg: `Das aktive Feld ${index + 1} ist nicht im Bild.` })
      }
    })

    test('sperrt ein Dateifeld im Menü und entsperrt es mit dem Schloss', async () => {
      await openProject()
      await fileRow('README.md').click()
      await goTo('splitRight')
      await expect(fields()).toHaveCount(2)
      const file = find('.file-preview')
      await host.contextMenu.capture()
      try {
        await find('button.more', file).click()
        await waitUntil(() => host.contextMenu.captured())
        await chooseInEntryMenu('Feld sperren')
      } finally {
        await restoreMenus()
      }
      const unlock = find('button.unlock-pane', file)
      await expect(unlock).toHaveAttribute('aria-label', 'Feld entsperren')
      await expect(find('button.close-pane', file)).not.toBeAttached()
      await goTo('closePane')
      await expect(fields()).toHaveCount(2)
      await unlock.click()
      await find('button.close-pane', file).click()
      await expect(fields()).toHaveCount(1)
    })

    test('Esc schließt nie ein Feld: vergrößert stellt es die Anordnung wieder her, dann führt es ohne Rückfrage ins Raster', async () => {
      await openProject()
      await fileRow('README.md').click()
      await menuOf(fileRow(second))
      await chooseInEntryMenu('Rechts daneben öffnen')
      await expect(fields()).toHaveCount(2)
      await goTo('maximize')
      // Erst vergrößert, dann Esc: Das Menü kommt über den Hauptprozess, die Taste direkt.
      await expect(find('section.field.active button.maximize-pane')).toHaveAttribute(
        'aria-label',
        'Anordnung wiederherstellen'
      )
      await keys(Key.Escape)
      await expect(find('section.field.active button.maximize-pane')).toHaveAttribute('aria-label', 'Vergrößern')
      await expect(fields()).toHaveCount(2)
      await expect(find('h1=Sessions')).not.toBeVisible()
      // Das zweite Esc führt ins Raster; die Anordnung bleibt dahinter stehen.
      await keys(Key.Escape)
      await expect(find('dialog.ask-dialog')).not.toBeAttached()
      await expect(find('h1=Sessions')).toBeVisible()
      await expect(find('button.open-layout')).toHaveText('Workspace', innerText)
      await find('button.open-layout').click()
      await expect(fields()).toHaveCount(2)
    })
  })
})
