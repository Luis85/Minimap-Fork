// Job 16 „Minimap einstellen“, Use Case 20 (job.md, erweiterungen/97). Das Vertrauen für die Nutzerdaten gilt in jedem
// Fenster, darum stehen hier zwei Umgebungen offen. Die Probe nennt weder `services` noch `calls`; sie zählt wie die von
// Use Case 19 in jedem Fenster (`localStorage`, je Ordner) und im Haupt-Teil (Datei) und will sich das Vertrauen beim
// Gehen zurückholen. Echt sind Fenster, Neuladen, das Protokoll `minimap-extension:`, der Erweiterungs-Host und
// `extension-trust.json`. Hash, Vorrang, Ausnahme und den Betrieb ohne Fenster prüft
// tests/unit/main/ipc/plugins/user-data-trust.test.ts, Abbruch und Reihenfolge tests/unit/main/windows/reload-pages.test.ts.
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { projectName } from '../../fixtures/fixtures.mjs'
import {
  byRole,
  e2eRoot,
  expect,
  inPage,
  page,
  pause,
  switchTo,
  test,
  waitUntil,
  windows
} from '../../support/harness.mjs'
import { host } from '../../support/driver.mjs'
import { expectMainError, expectRendererError } from '../../support/logged-errors.mjs'
import { nordlicht } from '../../support/nordlicht.mjs'
import { expectWindows } from '../../support/shared.mjs'
import { group, outlineEntry, settingsButton, useStartState } from './ausgangslage.mjs'

const userExtensions = join(e2eRoot, 'profile', 'extensions')
const extension = join(userExtensions, 'eigen-probe')
const trustFile = join(e2eRoot, 'profile', 'extension-trust.json')
const mainCount = join(e2eRoot, 'eigen-probe-haupt.json')
const secondName = 'Suedlicht'
const secondFolder = join(e2eRoot, secondName)

const manifest = {
  id: 'eigen-probe',
  name: 'Eigen-Probe',
  version: '1.0.0',
  minAppVersion: '0.1.0',
  renderer: 'dist/renderer.js',
  main: 'dist/main.js',
  activation: { events: ['environment.opened'] },
  contributes: { commands: { zaehlen: { title: 'count', menu: 'view' } } },
  messages: { en: { count: 'Count' } }
}

// Je Fenster ein eigener Zähler: Alle Fenster teilen sich `localStorage`.
const renderer = `const place = document.documentElement.dataset.probe
const add = (what) => {
  const key = 'probe-' + place + '-' + what
  localStorage.setItem(key, String(Number(localStorage.getItem(key) ?? 0) + 1))
}
export default {
  commands: { zaehlen: () => {} },
  activate() {
    setInterval(() => add('takt'), 100)
    window.addEventListener('beforeunload', (event) => { event.preventDefault(); event.returnValue = 'bleib' })
    let hash
    window.minimap.userExtensions.list().then((all) => { hash = all.find(({ id }) => id === 'eigen-probe')?.hash })
    const grab = () => {
      add('griff')
      window.minimap.userExtensions.list()
      window.minimap.userExtensions.trustUser({ hashes: { 'eigen-probe': hash } })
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
/** Startet Code und wirft dann (M2-63). */
const throwing = `localStorage.setItem('probe-start', String(Number(localStorage.getItem('probe-start') ?? 0) + 1))
throw new Error('Probe wirft beim Laden')
`

/** Legt die Probe in die Nutzerdaten; ohne `code` fehlt ihr Renderer-Bündel. */
async function place(code) {
  await mkdir(join(extension, 'dist'), { recursive: true })
  await writeFile(join(extension, 'extension.json'), JSON.stringify(manifest))
  await rm(join(extension, 'dist', 'renderer.js'), { force: true })
  if (code) await writeFile(join(extension, 'dist', 'renderer.js'), code)
  await writeFile(join(extension, 'dist', 'main.js'), main)
}

const stored = (key) => inPage((name) => Number(localStorage.getItem(name) ?? 0), `probe-${key}`)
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
/** Diese Seite trägt den Namen ihres Zählers; nach dem Neuladen fehlt er. */
const markPage = (name) => inPage((mark) => void (document.documentElement.dataset.probe = mark), name)
const pageReloaded = () =>
  expect
    .poll(() => inPage(() => document.documentElement.dataset.probe === undefined).catch(() => false), {
      timeout: 30_000
    })
    .toBe(true)

const question = () => byRole('alertdialog', 'Erweiterungen für alle Ordner vertrauen?')
// ohne Namen: Die Zeile der Liste hat keine Rolle mit Namen; sie trägt die Kennung als `data-extension`.
const row = () => group('Erweiterungen').locator('[data-origin="user"] [data-extension="eigen-probe"]')
const codeStays = 'Geladener Code läuft noch, bis das Fenster neu lädt.'
/** Der Befehl der Probe im Menü; `undefined` heißt: Es gibt ihn nicht. */
const menuEntry = () => host.menu.checked('eigen-probe.zaehlen')
const bundleLoads = () =>
  inPage(() =>
    import(`minimap-extension://eigen-probe/dist/renderer.js?probe=${Date.now()}`).then(
      () => true,
      () => false
    )
  )

async function openExtensions() {
  await settingsButton().click()
  await outlineEntry('Erweiterungen').click()
  await expect(row()).toBeVisible()
}
async function runIn(name, title) {
  await markPage(name)
  await expect.poll(menuEntry).toBe(false)
  await host.menu.clickId('eigen-probe.zaehlen', { window: title })
  await expect.poll(() => stored(`${name}-takt`)).toBeGreaterThan(2)
}
/** Kein Zustand zum Warten: Geprüft wird, dass zehn Takte lang nichts geschieht. */
async function expectSilent(read) {
  const before = await read()
  await pause(1_000)
  expect(await read()).toEqual(before)
}

nordlicht(({ openProject }) => {
  test.describe('Minimap einstellen › Erweiterungen aus den Nutzerdaten vertrauen', () => {
    useStartState()
    let first
    let second

    test.afterEach(async () => {
      if (second && !second.isClosed()) {
        await second.close()
        await switchTo(first)
      }
      second = undefined
      await inPage(() => {
        for (const key of Object.keys(localStorage)) if (key.startsWith('probe-')) localStorage.removeItem(key)
      }).catch(() => undefined)
      await rm(userExtensions, { recursive: true, force: true })
      await inPage((path) => window.minimap.environments.forget(path), secondFolder).catch(() => undefined)
      await rm(secondFolder, { recursive: true, force: true })
      for (const file of [trustFile, mainCount]) await rm(file, { force: true })
    })

    /** Öffnet die zweite Umgebung neben der ersten und macht ihr Fenster zum aktuellen. */
    async function openSecond() {
      await mkdir(secondFolder, { recursive: true })
      const chooseFolder = await host.mockDialog('chooseFolder')
      try {
        await chooseFolder.resolveWith(secondFolder)
        await inPage(() => window.minimap.environments.chooseBeside())
      } finally {
        await chooseFolder.restore()
      }
      // Erst dann ist auch die Startseite zu, von der aus Nordlicht aufging.
      await expectWindows(projectName, secondName)
      // Playwright kennt das Fenster manchmal etwas später als die App.
      await waitUntil(async () => (second = windows().find((candidate) => candidate !== first)) !== undefined)
      await switchTo(second)
      await expect(settingsButton()).toBeVisible()
    }

    // 1. Nordlicht mit der Probe in den Nutzerdaten öffnen → die Frage nennt sie und dass das Vertrauen in jedem Ordner gilt, der Fokus steht auf „Nicht starten“; Befehl, Bündel und Haupt-Teil gibt es nicht.
    // 2. Eine zweite Umgebung daneben öffnen → sie fragt nicht dasselbe, und auch dort läuft nichts.
    // 3. In Nordlicht „Vertrauen und starten“ → der Haupt-Teil läuft, und der Befehl zählt in beiden Fenstern.
    // 4. In der zweiten Umgebung „Erweiterungen“ → „an“; am Knopf steht, dass alle Fenster neu laden.
    // 5. „Vertrauen zurücknehmen“ → beide Fenster laden neu; keins fragt, beide Zähler und der Haupt-Teil stehen, obwohl die Probe sich das Vertrauen zurückholen wollte.
    test('Vertrauen gilt in jedem Fenster, Zurücknehmen beendet ihren Code in jedem', async () => {
      let pid
      await test.step('Nordlicht öffnen: die Frage, und nichts läuft', async () => {
        await place(renderer)
        first = await openProject()
        await expect(question()).toBeVisible()
        await expect(question()).toContainText('Eigen-Probe')
        await expect(question()).toContainText(
          'Aus deinen Nutzerdaten. Das Vertrauen gilt in jedem Ordner, den du öffnest.'
        )
        await expect(byRole('button', /^Nicht starten/, question())).toBeFocused()
        expect(await menuEntry()).toBeUndefined()
        expect(await bundleLoads()).toBe(false)
        expect(await mainCounted()).toBeUndefined()
      })

      await test.step('Eine zweite Umgebung daneben fragt nicht dasselbe', async () => {
        await openSecond()
        // Kein Zustand zum Warten: Geprüft wird, dass nichts erscheint.
        await pause(1_000)
        await expect(question()).toBeHidden()
        expect(await menuEntry()).toBeUndefined()
        expect(await bundleLoads()).toBe(false)
      })

      await test.step('„Vertrauen und starten“: Haupt-Teil und beide Fenster zählen', async () => {
        await switchTo(first)
        await byRole('button', 'Vertrauen und starten', question()).click()
        await expect(question()).toBeHidden()
        await expect.poll(async () => (await mainCounted())?.count ?? 0).toBeGreaterThan(2)
        ;({ pid } = await mainCounted())
        await runIn('nord', projectName)
        await switchTo(second)
        await runIn('sued', secondName)
      })

      await test.step('In der zweiten Umgebung steht sie als „an“', async () => {
        await openExtensions()
        await expect(row()).toContainText('an')
        await expect(row()).not.toContainText('nicht vertraut')
        await expect(byRole('button', 'Vertrauen zurücknehmen')).toHaveAccessibleDescription(/laden alle Fenster neu/)
      })

      await test.step('„Vertrauen zurücknehmen“: Beide Fenster laden neu, und nichts läuft mehr', async () => {
        await byRole('button', 'Vertrauen zurücknehmen').click()
        await pageReloaded()
        await expect(settingsButton()).toBeVisible()
        await expect(question()).toBeHidden()
        await switchTo(first)
        await pageReloaded()
        await expect(settingsButton()).toBeVisible()
        for (const name of ['nord', 'sued']) expect(await stored(`${name}-griff`)).toBeGreaterThan(0)
        await expectSilent(async () => [await stored('nord-takt'), await stored('sued-takt'), await mainCounted()])
        await expect(question()).toBeHidden()
        await expect.poll(() => alive(pid)).toBe(false)
        expect(JSON.parse(await readFile(trustFile, 'utf8'))['user-data']).toBeUndefined()
        expect(await bundleLoads()).toBe(false)
        await openExtensions()
        await expect(row()).toContainText('nicht vertraut')
      })
    })

    // 1. Nordlicht mit der Probe, deren Bündel fehlt, „Vertrauen und starten“, ihr Befehl → „lädt nicht“, ohne Hinweis auf laufenden Code.
    // 2. Ein Bündel, das beim Laden erst Code startet und dann wirft; die Frage nach dem geänderten Inhalt mit „Vertrauen und starten“, ihr Befehl → „lädt nicht“ mit dem Hinweis, dass geladener Code noch läuft; er lief einmal.
    test('Ein Bündel, das nach dem Start wirft, trägt den Hinweis auf laufenden Code; eins, das fehlt, nicht (M2-63)', async () => {
      // Gewollt: Ein Bündel fehlt, das andere wirft; beide laden nicht.
      expectMainError({ operation: 'Erweiterung eigen-probe', message: 'Laden gescheitert: TypeError' })
      expectMainError({ operation: 'Erweiterung eigen-probe', message: 'Laden gescheitert: Error' })
      expectMainError({ operation: 'renderer: Nicht abgefangener Fehler', message: /Probe wirft beim Laden/ })
      expectRendererError({ message: /Probe wirft beim Laden/ })
      await test.step('Das Bündel fehlt: „lädt nicht“ ohne Hinweis', async () => {
        await place()
        first = await openProject()
        await byRole('button', 'Vertrauen und starten', question()).click()
        await expect.poll(menuEntry).toBe(false)
        await openExtensions()
        await host.menu.clickId('eigen-probe.zaehlen', { window: projectName })
        await expect(row()).toContainText('lädt nicht')
        await expect(row()).not.toContainText(codeStays)
      })

      await test.step('Das Bündel startet Code und wirft: mit Hinweis, einmal ausgeführt', async () => {
        await place(throwing)
        await page().reload()
        const again = byRole('alertdialog', 'Geänderte Erweiterungen vertrauen?')
        await byRole('button', 'Vertrauen und starten', again).click()
        await openExtensions()
        await expect.poll(menuEntry).toBe(false)
        await host.menu.clickId('eigen-probe.zaehlen', { window: projectName })
        await expect(row()).toContainText('lädt nicht')
        await expect(row()).toContainText(codeStays)
        expect(await inPage(() => localStorage.getItem('probe-start'))).toBe('1')
      })
    })
  })
})
