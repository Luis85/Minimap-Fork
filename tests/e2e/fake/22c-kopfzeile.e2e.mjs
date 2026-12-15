// Kopfzeile je Bereich der Seitenleiste (app-rahmen/66, Entscheidungen 6, 12 und 17): bündig bei 16 px mit dem
// Inhalt darunter, der Name als Weg zur Übersicht mit `aria-current` und dem Pfeil zurück, und Board und Lauf ohne
// eigenen Weg zurück. Die Hilfen stehen in support/session-tree.mjs.
import { mkdir, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { expect, find, inPage, restartApp, test } from '../support/harness.mjs'
import { choose, goTo, openProject, project } from './support/session-tree.mjs'

/** Ein Feature mit Ticket fürs Board und ein Clickdummy ohne Prototyp: Studio zeigt ihn unter „Nicht eingerichtet“. */
const feature = join(project, '.scratch', 'kopf')
const clickdummyFolder = join(feature, 'prototype', 'karte')
const heading = (area) => find(`#sidebar-heading-${area}`)
const headingLink = (area) => find(`#sidebar-heading-${area} button.heading-link`)

/**
 * Wo Name und erste Zeilen eines Bereichs beginnen, in px vom linken Rand der Seitenleiste: der Text des
 * Namens (der Knopf rückt nur seine Fläche nach links) und je Zeile der Beginn ihres Inhalts nach dem Innenabstand.
 */
const lefts = (area, selectors) =>
  inPage(
    ({ area, selectors }) => {
      const edge = document.querySelector('aside#environment-explorer').getBoundingClientRect().left
      const panel = document.getElementById(`sidebar-panel-${area}`)
      const name = panel.querySelector('h2 .heading-link span') ?? panel.querySelector('h2')
      const range = document.createRange()
      range.selectNodeContents(name)
      const start = (element) => {
        const style = getComputedStyle(element)
        return element.getBoundingClientRect().left + parseFloat(style.paddingLeft) + parseFloat(style.borderLeftWidth)
      }
      return {
        heading: Math.round(range.getBoundingClientRect().left - edge),
        content: Object.fromEntries(
          selectors.map((selector) => {
            const element = panel.querySelector(selector)
            return [selector, element ? Math.round(start(element) - edge) : null]
          })
        )
      }
    },
    { area, selectors }
  )

test.describe('Kopfzeile je Bereich (app-rahmen/66)', () => {
  test.beforeAll(async () => {
    await mkdir(clickdummyFolder, { recursive: true })
    await writeFile(join(clickdummyFolder, 'clickdummy.html'), '<!doctype html><title>Karte</title>\n')
    await mkdir(join(feature, 'issues'), { recursive: true })
    await writeFile(join(feature, 'spec.md'), '---\ndescription: "Test der Kopfzeile."\n---\n# Kopf\n')
    await writeFile(join(feature, 'issues', '01-kopf.md'), '# 01: Kopf\n\n**Status:** ready-for-agent\n')
    // Die Datei davor ließ das Fenster der Umgebung offen; nach dem Neustart steht die Startseite da.
    await restartApp()
    await openProject()
  })

  test.afterAll(async () => {
    await rm(feature, { recursive: true, force: true })
    // Der Bereich bleibt im Profil: Dateien wieder einstellen, damit die Fälle danach nicht betroffen sind.
    await choose('explorer')
  })

  test('Name und erste Zeilen beginnen in Sessions, Dateien, Worktrees und Studio bei 16 px', async () => {
    // Je Bereich: die Zeilen, die gemessen werden, und worauf zu warten ist. Der Chip „Filter aktiv“ steht nur mit
    // einem Filter (app-rahmen/72), der Hauptordner in Worktrees fehlt ohne Git; dann steht dort ein zentrierter Hinweis.
    // Beim Chip zählt der Rahmen, nicht der Text darin: gemessen wird seine Zeile, in der er beginnt. Dateien hat
    // kein Suchfeld mehr (app-rahmen/63), dort steht der Baum gleich unter der Kopfzeile.
    const cases = [
      ['sessions', ['.filter-line', '#session-tree li[role="treeitem"]'], '#session-tree'],
      ['explorer', ['[role="tree"] li[role="treeitem"]'], '[role="tree"] li[role="treeitem"]'],
      ['worktrees', ['.main-row'], '.main-row, .empty'],
      ['studio', ['.side-section', '[data-studio-unset]'], '[data-studio-unset]']
    ]
    for (const [area, selectors, ready] of cases) {
      // Der Abschnitt Sessions steht im Workspace, seit es den eigenen Bereich nicht mehr gibt.
      await choose(area === 'sessions' ? 'workspace' : area)
      const panel = find(`#sidebar-panel-${area}`)
      await expect(panel).toBeVisible()
      await expect(find(ready, panel)).toBeAttached()
      const measured = await lefts(area, selectors)
      expect(measured.heading, `${area}: Name`).toBe(16)
      for (const [selector, left] of Object.entries(measured.content)) {
        if (left !== null) expect(left, `${area}: ${selector}`).toBe(16)
      }
    }
  })

  test('der Name führt zur Übersicht, mit `aria-current` und, im Board, dem Pfeil zurück', async () => {
    await goTo('go-features')
    await expect(find('#ribbon-features')).toHaveAttribute('aria-current', 'true')
    await expect(heading('features')).toHaveText('Feature Backlog')
    await expect(headingLink('features')).toHaveAttribute('aria-current', 'page')
    await find('button.feature-row*=Kopf').click()
    await expect(find('section.board-page')).toBeVisible()
    // Das Board hat keinen eigenen Weg zurück mehr (Entscheidung 17).
    await expect(find('section.board-page .back-link')).not.toBeAttached()
    await expect(headingLink('features')).not.toHaveAttribute('aria-current')
    await expect(headingLink('features')).toHaveAttribute('title', 'Zurück zu Feature Backlog')
    await expect(find('#sidebar-heading-features button.heading-link svg')).toBeVisible()
    await headingLink('features').click()
    await expect(find('section.board-page')).not.toBeVisible()
    await expect(headingLink('features')).toHaveAttribute('aria-current', 'page')
    await expect(find('#sidebar-heading-features button.heading-link svg')).not.toBeAttached()
  })
})
