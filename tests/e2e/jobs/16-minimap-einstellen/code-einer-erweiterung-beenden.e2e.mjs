// Job 16 „Minimap einstellen“, Use Case 19 (job.md, erweiterungen/96). Die Probe hält Code am Leben, wie es eine
// nachlässige Erweiterung tut: ein Timer und ein Zuhörer ohne `own`, je Takt ein Aufruf über `window.minimap` und die
// API v1, ein `beforeunload`, das nicht gehen lassen will, und ein Haupt-Teil mit eigenem Timer. Beim Gehen versucht sie,
// sich das Vertrauen zurückzuholen (M2-62), und hält die Seite dafür je Ereignis kurz fest. Sie zählt im Fenster
// in `localStorage` (übersteht das Neuladen, das Zählen aber nicht) und im Haupt-Teil in eine Datei. Echt sind Fenster,
// Neuladen, `will-prevent-unload`, das Protokoll `minimap-extension:`, der Erweiterungs-Host und
// `extension-trust.json`. Reihenfolge, Widerruf und mehrere Fenster prüft tests/unit/main/windows/reload-pages.test.ts.
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { projectName, sessionTitles } from '../../fixtures/fixtures.mjs'
import {
  byRole,
  e2eRoot,
  expect,
  find,
  findAll,
  inPage,
  keys,
  Key,
  pause,
  pointer,
  test
} from '../../support/harness.mjs'
import { host } from '../../support/driver.mjs'
import { nordlicht } from '../../support/nordlicht.mjs'
import { chooseInEntryMenu, goTo, menuOf, project, sidebarTab } from '../../support/shared.mjs'
import { attachRunning, attachStarts, restoreAgents, runInBackground } from '../../support/start-state.mjs'
import { joinedBuffer } from '../../support/terminal-text.mjs'
import { group, outlineEntry, settingsButton, useStartState } from './ausgangslage.mjs'

const extension = join(project, '.minimap', 'extensions', 'dauer-probe')
const trustFile = join(e2eRoot, 'profile', 'extension-trust.json')
const mainCount = join(e2eRoot, 'dauer-probe-haupt.json')
const note = join(project, 'probe-notiz.txt')

const manifest = {
  id: 'dauer-probe',
  name: 'Dauer-Probe',
  version: '1.0.0',
  minAppVersion: '0.1.0',
  renderer: 'dist/renderer.js',
  main: 'dist/main.js',
  activation: { events: ['environment.opened'] },
  contributes: { commands: { zaehlen: { title: 'count', menu: 'view' } } },
  messages: { en: { count: 'Count' } }
}

const renderer = `const add = (key) => localStorage.setItem('probe-' + key, String(Number(localStorage.getItem('probe-' + key) ?? 0) + 1))
export default {
  commands: { zaehlen: () => {} },
  activate({ api }) {
    setInterval(() => {
      add('takt')
      window.minimap.accounts.list().then(() => add('fenster'), () => {})
      api.tickets.list().then(() => add('api'), () => {})
    }, 100)
    document.addEventListener('click', () => add('klick'), true)
    window.addEventListener('beforeunload', (event) => { event.preventDefault(); event.returnValue = 'bleib' })
    let hash
    window.minimap.userExtensions.list().then((all) => { hash = all.find(({ id }) => id === 'dauer-probe')?.hash })
    const grab = () => {
      add('griff')
      window.minimap.userExtensions.list()
      window.minimap.userExtensions.trust({ hashes: { 'dauer-probe': hash } })
      const until = performance.now() + 80
      while (performance.now() < until);
    }
    for (const leaving of ['beforeunload', 'pagehide']) window.addEventListener(leaving, grab)
  }
}
`
const main = `import { writeFileSync } from 'node:fs'
let count = 0
export default {
  activate() {
    setInterval(() => writeFileSync(${JSON.stringify(mainCount)}, JSON.stringify({ pid: process.pid, count: ++count })), 100)
  }
}
`

/** Was die Probe im Fenster zählte: Takte, geglückte Aufrufe und Klicks. */
const counted = () =>
  inPage(() =>
    Object.fromEntries(
      ['takt', 'fenster', 'api', 'klick'].map((key) => [key, Number(localStorage.getItem(`probe-${key}`) ?? 0)])
    )
  )
/** Was ihr Haupt-Teil zählte; `undefined`, solange er nie lief oder gerade schreibt. */
const mainCounted = () =>
  readFile(mainCount, 'utf8')
    .then((text) => JSON.parse(text))
    .catch(() => undefined)
/** Lebt der Prozess noch? */
function alive(pid) {
  try {
    process.kill(pid, 0)
    return true
  } catch {
    return false
  }
}

/** Wie viele der gestarteten `claude attach` dieser Session leben; das nachgebaute schreibt je Start seine PID. */
const attached = async (attachId) => {
  const starts = await readFile(join(e2eRoot, `eingabe-${attachId}.starts`), 'utf8')
  return starts.split('\n').filter((pid) => pid && alive(Number(pid))).length
}

/** Zwei Stände im Abstand vieler Takte; ohne laufenden Code gleich. */
async function expectSilent(read) {
  const before = await read()
  // Kein Zustand zum Warten: Geprüft wird, dass zehn Takte lang nichts geschieht.
  await pause(1_000)
  expect(await read()).toEqual(before)
}
async function expectCounting() {
  const before = await counted()
  await expect
    .poll(async () => {
      const now = await counted()
      return now.takt > before.takt && now.fenster > before.fenster && now.api > before.api
    })
    .toBe(true)
}

/** Diese Seite trägt eine Marke; nach dem Neuladen fehlt sie. */
const markPage = () => inPage(() => void (window.probeSeite = true))
const pageMarked = () => inPage(() => window.probeSeite === true).catch(() => undefined)
/** Auf einem ausgelasteten Rechner dauerte das Neuladen einmal 15 s; hielte die Probe es auf, käme es nie. */
const pageReloaded = () => expect.poll(pageMarked, { timeout: 30_000 }).toBe(false)

// ohne Namen: Die Zeile der Liste hat keine Rolle mit Namen; sie trägt die Kennung als `data-extension`.
const row = () => group('Erweiterungen').locator('[data-origin="folder"] [data-extension="dauer-probe"]')
const probeSwitch = () => byRole('checkbox', /^Dauer-Probe/, group('Erweiterungen'))
const revokeButton = () => byRole('button', 'Vertrauen zurücknehmen')
const reloadButton = () => byRole('button', 'Fenster neu laden', row())
const trustQuestion = () => byRole('alertdialog', 'Erweiterungen aus „Nordlicht“ vertrauen?')
/** Eine Zeile im Explorer; ihr Name trägt sonst, ob die Datei im Feld steht. */
const fileRow = (name) => find(`[role="treeitem"][title="${name}"]`)
const editor = () => byRole('textbox', 'Text der Datei')
const unsavedQuestion = () => byRole('dialog', '„probe-notiz.txt“ hat ungespeicherte Änderungen.')
const whiteboard = () => byRole('region', 'Auf der App zeichnen')
const tool = (name) => byRole('button', name, byRole('toolbar', 'Whiteboard'))
const drawingsQuestion = () => byRole('dialog', 'Zeichnungen auf der App sind nicht gespeichert.')
// ohne Namen: Die Striche sind für Vorleser ausgeblendet.
const strokes = () => findAll('.strokes path', whiteboard())
const sessionTile = () =>
  findAll('article').filter({ has: byRole('button', `Session öffnen: ${sessionTitles.finished}`) })
const shellText = () => joinedBuffer('.shell-pane .stage .host', '.shell-terminal .host')
/** Die letzte Zeile `tick n` der Shell. */
const lastTick = async () => Math.max(0, ...[...(await shellText()).matchAll(/tick (\d+)/g)].map(([, n]) => Number(n)))
const kept = () => inPage(() => window.minimap.shell.kept())

async function openExtensions() {
  await settingsButton().click()
  await outlineEntry('Erweiterungen').click()
  await expect(row()).toBeVisible()
}

/** Vertrauen, Befehl wählen: Das Bündel lädt und zählt. */
async function trustAndRun() {
  await byRole('button', 'Vertrauen und starten', trustQuestion()).click()
  await expect(trustQuestion()).toBeHidden()
  await expect.poll(() => host.menu.checked('dauer-probe.zaehlen')).toBe(false)
  await host.menu.clickId('dauer-probe.zaehlen', { window: projectName })
  await expectCounting()
}

/** Die neue Seite steht; die Vertrauensfrage kommt nach dem Entzug nicht gleich wieder (E297). */
async function reloadedUntrusted() {
  await pageReloaded()
  await expect(settingsButton()).toBeVisible()
  // Kein Zustand zum Warten: Geprüft wird, dass nichts erscheint.
  await pause(1_000)
  await expect(trustQuestion()).toBeHidden()
}

nordlicht(({ openProject }) => {
  test.describe('Minimap einstellen › Code einer Erweiterung beenden', () => {
    useStartState()
    test.beforeEach(async () => {
      await mkdir(join(extension, 'dist'), { recursive: true })
      await writeFile(join(extension, 'extension.json'), JSON.stringify(manifest))
      await writeFile(join(extension, 'dist', 'renderer.js'), renderer)
      await writeFile(join(extension, 'dist', 'main.js'), main)
    })
    test.afterEach(async () => {
      await inPage(() => {
        for (const key of ['takt', 'fenster', 'api', 'klick', 'griff']) localStorage.removeItem(`probe-${key}`)
        return window.minimap.shell.kept().then((shells) => {
          for (const { terminalId } of shells) window.minimap.terminal.close({ terminalId })
        })
      }).catch(() => undefined)
      await restoreAgents()
      await rm(join(project, '.minimap', 'extensions'), { recursive: true, force: true })
      for (const file of [trustFile, mainCount, note]) await rm(file, { force: true })
    })

    // 1. Nordlicht mit der Probe öffnen, „Vertrauen und starten“, ihr Befehl im Menü → Timer, Aufrufe und Haupt-Teil zählen.
    // 2. „Einstellungen“, „Erweiterungen“ → die Probe ist „an“; unter „Vertrauen zurücknehmen“ steht, dass das Fenster neu lädt.
    // 3. „Vertrauen zurücknehmen“ → das Fenster lädt trotz ihres `beforeunload` neu, ohne die Vertrauensfrage gleich wieder zu stellen.
    // 4. → Timer, Aufrufe und Zuhörer stehen, auch nach Klicks; die Probe ist „nicht vertraut“, obwohl sie sich das Vertrauen beim Gehen zurückholen wollte.
    // 5. → der Prozess des Haupt-Teils ist beendet und startet nicht wieder.
    test('Vertrauen zurücknehmen lädt das Fenster neu; danach läuft von der Erweiterung nichts mehr', async () => {
      let pid
      await test.step('Nordlicht öffnen, vertrauen, den Befehl wählen: die Probe zählt', async () => {
        await openProject()
        await trustAndRun()
        await expect.poll(async () => (await mainCounted())?.count ?? 0).toBeGreaterThan(2)
        ;({ pid } = await mainCounted())
      })

      await test.step('In den Einstellungen steht, dass das Fenster neu lädt', async () => {
        await openExtensions()
        await expect(row()).toContainText('an')
        await expect(revokeButton()).toHaveAccessibleDescription(/lädt das Fenster neu/)
        expect((await counted()).klick).toBeGreaterThan(0)
      })

      await test.step('„Vertrauen zurücknehmen“: Das Fenster lädt neu und fragt nicht gleich wieder', async () => {
        await markPage()
        await revokeButton().click()
        await reloadedUntrusted()
      })

      await test.step('Beim Gehen griff die Probe nach dem Vertrauen und bekam es nicht', async () => {
        expect(await inPage(() => Number(localStorage.getItem('probe-griff') ?? 0))).toBeGreaterThan(0)
        expect(JSON.parse(await readFile(trustFile, 'utf8'))[project]).toBeUndefined()
      })

      await test.step('Timer, Aufrufe und Zuhörer stehen; „nicht vertraut“', async () => {
        const { klick } = await counted()
        await openExtensions()
        await expect(row()).toContainText('nicht vertraut')
        await expectSilent(counted)
        expect((await counted()).klick).toBe(klick)
      })

      await test.step('Der Haupt-Teil ist beendet und startet nicht wieder', async () => {
        await expect.poll(() => alive(pid)).toBe(false)
        await expectSilent(mainCounted)
      })
    })

    // 1. Nordlicht mit der zählenden Probe, README.md und daneben probe-notiz.txt öffnen, „!“ tippen → ungespeichert.
    // 2. „Vertrauen zurücknehmen“ → die Rückfrage zu probe-notiz.txt.
    // 3. „Abbrechen“ → nichts lädt neu, die Probe ist „an“ und zählt weiter, der Text bleibt.
    // 4. Noch einmal, „Verwerfen“ → das Fenster lädt neu; die Datei auf der Platte ist unverändert, der Editor zeigt sie.
    test('Mit ungespeicherter Datei fragt das Zurücknehmen vorher; „Abbrechen“ lässt alles, wie es war', async () => {
      await test.step('Die Probe zählt, probe-notiz.txt ist geändert', async () => {
        await writeFile(note, 'notiz')
        await openProject()
        await trustAndRun()
        // Zwei Felder: Den losen Tab einer einzelnen Datei ersetzten die Einstellungen, und schon das fragte.
        await sidebarTab('explorer').click()
        await fileRow('README.md').click()
        await menuOf(fileRow('probe-notiz.txt'))
        await chooseInEntryMenu('Rechts daneben öffnen')
        await expect(editor()).toHaveValue('notiz')
        await editor().press('End')
        await keys('!')
        await expect(editor()).toHaveValue('notiz!')
      })

      await test.step('„Vertrauen zurücknehmen“: die Rückfrage', async () => {
        await openExtensions()
        await markPage()
        await revokeButton().click()
        await expect(unsavedQuestion()).toBeVisible()
      })

      await test.step('„Abbrechen“: weiter vertraut, die Probe läuft weiter', async () => {
        await byRole('button', 'Abbrechen', unsavedQuestion()).click()
        await expect(unsavedQuestion()).toBeHidden()
        await expectCounting()
        expect(await pageMarked()).toBe(true)
        await expect(row()).toContainText('an')
        await expect(row()).not.toContainText('nicht vertraut')
        expect(JSON.parse(await readFile(trustFile, 'utf8'))).toMatchObject({
          [project]: { 'dauer-probe': expect.any(String) }
        })
      })

      await test.step('Noch einmal, „Verwerfen“: neu geladen, die Datei unverändert', async () => {
        await revokeButton().click()
        await byRole('button', 'Verwerfen', unsavedQuestion()).click()
        await reloadedUntrusted()
        await expectSilent(counted)
        expect(await readFile(note, 'utf8')).toBe('notiz')
        await sidebarTab('explorer').click()
        await fileRow('probe-notiz.txt').click()
        await expect(editor()).toHaveValue('notiz')
      })
    })

    // 1. Eine Session im Hintergrund, Nordlicht mit der zählenden Probe, „Neues Terminal“ mit `ticken` → beide laufen.
    // 2. „Erweiterungen“, „Auf der App zeichnen“, ein Strich, „Vertrauen zurücknehmen“ → die Rückfrage zu den Zeichnungen; „Abbrechen“ → der Strich bleibt.
    // 3. Noch einmal, „Verwerfen“ → das Fenster lädt neu, ohne nach Shell oder Session zu fragen.
    // 4. → dieselbe Shell schreibt weiter; die Session hängt wieder an, mit genau einem Prozess.
    test('Laufende Session und Shell überstehen das Zurücknehmen; ein ungespeichertes Whiteboard fragt vorher', async () => {
      const attachId = 'probe96'
      let shellId
      let starts
      await test.step('Session im Hintergrund, die Probe zählt, eine Shell mit `ticken`', async () => {
        await runInBackground(attachId)
        await openProject()
        await trustAndRun()
        await expect.poll(() => attachRunning(attachId)).toBe(true)
        await sidebarTab('explorer').click()
        await byRole('button', 'Neues Terminal').click()
        await expect.poll(shellText).toContain('fake$')
        await keys('ticken', Key.Enter)
        await expect.poll(shellText).toContain('tick 3')
        ;[{ shellId }] = await kept()
        starts = await attachStarts(attachId)
      })

      await test.step('Auf der App gezeichnet: „Vertrauen zurücknehmen“ fragt, „Abbrechen“ behält ihn', async () => {
        await openExtensions()
        await byRole('button', 'Auf der App zeichnen').click()
        await tool('Stift').click()
        await pointer.moveTo(whiteboard(), { x: -120, y: -60 })
        await pointer.down()
        await pointer.moveBy(160, 30, { duration: 80 })
        await pointer.up()
        await expect(strokes()).toHaveCount(1)
        // Mit dem Laserpointer bleibt die App bedienbar.
        await tool('Laserpointer').click()
        await markPage()
        await revokeButton().click()
        await expect(drawingsQuestion()).toBeVisible()
        await byRole('button', 'Abbrechen', drawingsQuestion()).click()
        await expect(strokes()).toHaveCount(1)
        await expectCounting()
        expect(await pageMarked()).toBe(true)
      })

      await test.step('Noch einmal, „Verwerfen“: Das Fenster lädt neu, ohne nach Shell oder Session zu fragen', async () => {
        await revokeButton().click()
        await byRole('button', 'Verwerfen', drawingsQuestion()).click()
        await reloadedUntrusted()
        await expectSilent(counted)
      })

      await test.step('Dieselbe Shell schreibt weiter', async () => {
        await goTo('backToGrid')
        const before = await lastTick()
        await expect.poll(lastTick).toBeGreaterThan(before + 5)
        expect(await kept()).toMatchObject([{ shellId, ended: false }])
      })

      await test.step('Die Session hängt wieder an, mit genau einem Prozess', async () => {
        await expect(sessionTile()).toBeVisible()
        await expect.poll(() => attachStarts(attachId)).toBe(starts + 1)
        await expect.poll(() => attached(attachId)).toBe(1)
      })
    })

    // 1. Nordlicht mit der vertrauten, nie benutzten Probe, „Erweiterungen“, abhaken → „aus“ ohne Hinweis.
    // 2. Anhaken, ihr Befehl im Menü → sie zählt.
    // 3. Abhaken → „aus“, der Hinweis mit „Fenster neu laden“; nichts lädt von selbst neu, der Zähler läuft weiter.
    // 4. „Fenster neu laden“ → der Zähler steht; die Probe ist „aus“, ohne Hinweis.
    test('Abschalten sagt, dass geladener Code noch läuft; „Fenster neu laden“ beendet ihn', async () => {
      await test.step('Nie benutzt: Abschalten ohne Hinweis', async () => {
        await openProject()
        await byRole('button', 'Vertrauen und starten', trustQuestion()).click()
        await openExtensions()
        await probeSwitch().uncheck()
        await expect(probeSwitch()).toHaveAccessibleDescription('aus')
        await expect(reloadButton()).toBeHidden()
      })

      await test.step('Wieder an, der Befehl lädt das Bündel', async () => {
        await probeSwitch().check()
        await expect.poll(() => host.menu.checked('dauer-probe.zaehlen')).toBe(false)
        await host.menu.clickId('dauer-probe.zaehlen', { window: projectName })
        await expectCounting()
      })

      await test.step('Abschalten: Der Hinweis steht da, geladener Code läuft weiter', async () => {
        await markPage()
        await probeSwitch().uncheck()
        await expect(row()).toContainText('Geladener Code läuft noch, bis das Fenster neu lädt.')
        await expect(reloadButton()).toBeVisible()
        await expectCounting()
        expect(await pageMarked()).toBe(true)
      })

      await test.step('„Fenster neu laden“: Der Zähler steht, der Hinweis ist weg', async () => {
        await reloadButton().click()
        await pageReloaded()
        await openExtensions()
        await expect(probeSwitch()).toHaveAccessibleDescription('aus')
        await expect(reloadButton()).toBeHidden()
        await expectSilent(counted)
      })
    })
  })
})
