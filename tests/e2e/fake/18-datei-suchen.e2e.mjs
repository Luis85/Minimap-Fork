import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { projectName } from '../fixtures/fixtures.mjs'
import {
  Key,
  expect,
  find,
  findAll,
  holdKey,
  inPage,
  innerText,
  keys,
  pause,
  releaseKey,
  test,
  waitUntil,
  e2eRoot
} from '../support/harness.mjs'
import { host } from '../support/driver.mjs'
import { isMac, project } from '../support/shared.mjs'
import { nordlicht } from '../support/nordlicht.mjs'

nordlicht(({ openProject }) => {
  test.describe('Datei suchen', () => {
    const root = e2eRoot
    const agentsFile = join(root, 'agents.json')
    // Die Suche der App mit dem Reiter „Dateien“ (suche/04).
    const search = () => find('dialog.app-search')
    const field = () => find('input', search())
    const firstHit = () => find('[role="option"][aria-selected="true"] .name', search())

    /** „Datei suchen“ im Menü. Echte Tasten erreichen das Menü von macOS nicht. */
    const chooseInMenu = () =>
      host.menu.click(['Datei', 'Datei suchen …'], { window: projectName }).then(({ accelerator }) => accelerator)

    /** Die markierte Zeile des Baums, wenn sie ganz im sichtbaren Teil liegt. */
    const markedRowInView = () =>
      inPage(() => {
        const row = document.querySelector('[role="treeitem"][aria-selected="true"]')
        if (!row) return undefined
        const view = row.closest('[role="tree"]').parentElement.parentElement.getBoundingClientRect()
        const { top, bottom } = row.getBoundingClientRect()
        return top >= view.top && bottom <= view.bottom ? row.title : undefined
      })

    const waitForMarkedRow = (path) =>
      waitUntil(async () => (await markedRowInView()) === path, {
        timeoutMsg: `„${path}“ ist im Baum nicht markiert zu sehen.`
      })

    // Die Dateien bleiben liegen. Der Testordner verschwindet nach dem Lauf.
    test.beforeAll(async () => {
      await mkdir(join(project, 'viele'), { recursive: true })
      await Promise.all([
        ...Array.from({ length: 150 }, (_, n) => writeFile(join(project, 'viele', `eintrag-${n}.txt`), '')),
        writeFile(join(project, 'viele', 'zuletzt-ziel.txt'), 'Ziel')
      ])
    })

    test('öffnet mit `/` im Baum, zeigt bei Enter die Datei und scrollt im Baum zu ihr (app-rahmen/63)', async () => {
      await openProject()
      // Das Feld „Datei suchen“ über dem Baum gibt es nicht mehr; `/` im Reiter öffnet mit „Dateien“.
      await inPage(() => document.querySelector('#environment-explorer [role="tree"]').focus())
      await keys('/')
      await expect(field()).toBeFocused()
      await expect(find('[role="tab"][aria-selected="true"]', search())).toHaveText('Dateien', innerText)
      await field().fill('zulziel')
      await expect(firstHit()).toHaveText('zuletzt-ziel.txt', innerText)
      await keys(Key.Enter)
      await expect(search()).not.toBeAttached()
      await expect(find('header .path')).toHaveText('viele/zuletzt-ziel.txt', innerText)
      await waitForMarkedRow('viele/zuletzt-ziel.txt')
    })

    test('öffnet aus dem Menü mit „Dateien“; Strg+Enter öffnet die Datei daneben (suche/04)', async () => {
      await openProject()
      await chooseInMenu()
      await field().fill('zulziel')
      await expect(firstHit()).toHaveText('zuletzt-ziel.txt', innerText)
      await keys(Key.Enter)
      await expect(find('header .path')).toHaveText('viele/zuletzt-ziel.txt', innerText)

      await chooseInMenu()
      await expect(field()).toBeFocused()
      await expect(find('[role="tab"][aria-selected="true"]', search())).toHaveText('Dateien', innerText)
      await keys('eintrag-149')
      await expect(firstHit()).toHaveText('eintrag-149.txt', innerText)
      await keys(isMac ? Key.Meta : Key.Ctrl, Key.Enter)
      await expect(search()).not.toBeAttached()
      await expect(findAll('.file-preview')).toHaveCount(2)
      await expect(find('section.field:nth-of-type(1) .file-preview h1')).toContainText('zuletzt-ziel.txt', innerText)
      await expect(find('section.field:nth-of-type(2) .file-preview h1')).toContainText('eintrag-149.txt', innerText)
    })

    test('öffnet sich nicht über einem Dialog', async () => {
      await openProject()
      await holdKey(Key.Alt)
      try {
        await find('button*=Neue Session').click()
      } finally {
        await releaseKey(Key.Alt)
      }
      await expect(find('dialog[open] h1')).toHaveText('Neue Session', innerText)
      await chooseInMenu()
      // Dass nichts geschieht, lässt sich nur abwarten.
      await pause(500)
      await expect(search()).not.toBeAttached()
      await keys(Key.Escape)
    })

    test('liegt über dem Terminal, das Esc erst nach dem Schließen wieder bekommt', async () => {
      const agents = await readFile(agentsFile, 'utf8')
      const received = () => readFile(join(root, 'eingabe-demo0035'), 'utf8')
      const focusedClass = () => inPage(() => document.activeElement.className)
      try {
        await writeFile(
          agentsFile,
          JSON.stringify([
            ...JSON.parse(agents),
            {
              sessionId: '00000000-0000-4000-8000-000000000003',
              id: 'demo0035',
              kind: 'background',
              status: 'idle',
              cwd: project,
              startedAt: Date.now()
            }
          ])
        )
        await openProject()
        await expect(find('article.has-live')).toBeVisible()
        await waitUntil(() =>
          received().then(
            () => true,
            () => false
          )
        )
        await find('article.has-live').click()
        await waitUntil(async () => (await focusedClass()) === 'xterm-helper-textarea')

        await chooseInMenu()
        await expect(field()).toBeFocused()
        await keys('nav')
        await expect(firstHit()).toHaveText('navigation.ts', innerText)
        await keys(Key.Escape)
        await expect(search()).not.toBeAttached()
        await waitUntil(async () => (await focusedClass()) === 'xterm-helper-textarea')
        await pause(300)
        expect(await received()).toBe('')

        await keys(Key.Escape)
        await waitUntil(async () => (await received()) !== '')
        expect(await received()).toBe('\x1b')
        await expect(find('.pane:not(.preview)')).toBeVisible()
      } finally {
        await writeFile(agentsFile, agents)
      }
    })
  })
})
