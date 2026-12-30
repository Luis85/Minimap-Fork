// Messung, keine Prüfung (remote-control/363): Wie lange die wichtigsten Wege am Handy dauern und was der Hauptprozess
// dabei tut, in Ruhe und während mehrere Chats arbeiten. Läuft nur auf Verlangen: `node tests/e2e/run.mjs --stage=leistung`
// nach `npm run build:e2e`. Das Handy ist ein Electron-Fenster in Handygröße; über Safari, das iPhone oder das Mobilfunknetz
// sagt es nichts. Ergebnis: `leistung.json` und `leistung.md` bei den Protokollen des Laufs, oder unter `MINIMAP_LEISTUNG_OUT`
// (Pfad ohne Endung).
import { execFileSync } from 'node:child_process'
import { writeFile } from 'node:fs/promises'
import { cpus, totalmem } from 'node:os'
import { join } from 'node:path'
import { measureWays, missingParts, performanceReport, reportText } from '../../../scripts/lib/e2e-leistung.mjs'
import { projectName } from '../fixtures/fixtures.mjs'
import {
  allowStarts,
  connectPhone,
  environment,
  shareComputer
} from '../jobs/18-vom-handy-weiterarbeiten/ausgangslage.mjs'
import { host } from '../support/driver.mjs'
import { foreignCall } from '../support/foreign-agent.mjs'
import { byRole, e2eRoot, expect, inPage, test } from '../support/harness.mjs'
import { freePort } from '../support/mcp-endpoint.mjs'
import { nordlicht } from '../support/nordlicht.mjs'
import { project } from '../support/shared.mjs'
import { setSettings } from '../support/start-state.mjs'
import {
  addWorktrees,
  firstPull,
  keepChatsWorking,
  lastMessage,
  longChat,
  pullText,
  size,
  writeProject
} from './leistung-testprojekt.mjs'

const out = process.env.MINIMAP_LEISTUNG_OUT ?? join(process.env.MINIMAP_E2E_ARTIFACTS ?? e2eRoot, 'leistung')
/** Wie oft jeder Weg je Abschnitt gemessen wird. */
const rounds = Number(process.env.MINIMAP_LEISTUNG_ROUNDS ?? 10)
const answer = 'Antwort aus claude'
const firstOrder = 'Beginne mit dem Fahrplan.'

/** Die Aufzeichnung aus 361 als fremder Agent mit dem Recht „Steuern“. */
async function recorder() {
  const port = await freePort()
  await setSettings({ mcpEndpointPort: port })
  expect(await inPage(() => window.minimap.mcpEndpoint.start())).toEqual({ state: 'running', port })
  const created = await host.clientTokens.create('Leistung', project)
  if ('reason' in created) throw new Error(`Kein Token für die Messung: ${created.reason}`)
  const { token, entry } = created
  await inPage(
    (clientId) => window.minimap.agentAccess.setPreGrant({ holder: { kind: 'client', clientId }, level: 'control' }),
    entry.clientId
  )
  return async (/** @type {string} */ operation, input = {}) => {
    const reply = await foreignCall(port, token, 'call-operation', { operation, input })
    if (reply.isError) throw new Error(`${operation}: ${JSON.stringify(reply.structured)}`)
    return /** @type {any} */ (reply.structured).result
  }
}

/**
 * Wartet, bis es zu sehen ist, und schaut alle 10 ms nach. `waitFor` von Playwright schaut nach 270 ms erst bei 770 ms
 * wieder nach; daraus würden Zeiten, die es am Handy nicht gibt.
 * @param {import('@playwright/test').Locator} locator
 */
async function shown(locator) {
  const until = performance.now() + 30_000
  while (!(await locator.isVisible())) {
    if (performance.now() > until) throw new Error(`Nicht zu sehen: ${locator}`)
    await new Promise((resolve) => setTimeout(resolve, 10))
  }
}

/**
 * Die Wege; jeder beginnt, wo der vorige endete, und reihum schließt sich der Kreis bei den Projekten.
 * @param {import('@playwright/test').Page} page
 * @returns {import('../../../scripts/lib/e2e-leistung.mjs').Way[]}
 */
function waysOn(page) {
  const tab = (/** @type {string} */ name) =>
    page.getByRole('navigation').getByRole('button', { name: new RegExp(`^${name}`) })
  const chat = page.getByRole('button', { name: new RegExp(longChat) }).first()
  const order = page.getByRole('button', { name: new RegExp(firstOrder.replace('.', '\\.')) }).first()
  const pull = page.getByRole('button', { name: new RegExp(firstPull) }).first()
  const answers = page.getByRole('log').getByText(answer, { exact: true })
  const back = () => byRole('button', 'Zurück', page).first().click()
  let sent = 1
  return [
    {
      name: 'Projekt öffnen',
      async run() {
        await byRole('button', new RegExp(`^${projectName}`), byRole('region', 'Geöffnet', page)).click()
        await shown(chat)
      },
      back: () => tab('Einstellungen').click()
    },
    {
      name: 'Chatübersicht öffnen',
      async run() {
        await tab('Chats').click()
        await shown(chat)
      }
    },
    {
      name: 'Chat mit langem Verlauf öffnen',
      async run() {
        await chat.click()
        await shown(page.getByText(lastMessage).first())
      },
      back
    },
    {
      name: 'Backlog öffnen',
      async run() {
        await tab('Backlog').click()
        await shown(pull)
      }
    },
    {
      name: 'Pull Request öffnen',
      async run() {
        await pull.click()
        await shown(page.getByText(pullText).first())
      },
      async back() {
        await back()
        await tab('Chats').click()
        await order.click()
        await shown(answers.nth(sent - 1))
      }
    },
    {
      name: 'Nachricht senden bis zur Antwort des Ersatzes',
      async run() {
        await byRole('textbox', 'Nachricht', page).fill(`Schritt ${sent}`)
        await page.getByRole('button', { name: 'Senden', exact: true }).click()
        await shown(answers.nth(sent))
      },
      async back() {
        sent += 1
        await back()
        await tab('Projekte').click()
        await shown(byRole('region', 'Geöffnet', page))
      }
    }
  ]
}

nordlicht(({ restartAndOpenProject }) => {
  test('Leistung: die wichtigsten Wege am Handy, in Ruhe und während Chats arbeiten', async () => {
    test.setTimeout(20 * 60_000)
    await restartAndOpenProject({ env: { ...environment.env, MINIMAP_E2E_GIT: '1' }, whileClosed: writeProject })
    const { page } = await connectPhone(await shareComputer())
    await allowStarts()
    const record = await recorder()

    await byRole('button', new RegExp(`^${projectName}`), byRole('region', 'Geöffnet', page)).click()
    await byRole('textbox', 'Auftrag', page).fill(firstOrder)
    await byRole('button', 'Senden', page).click()
    await page.getByRole('log').getByText(answer, { exact: true }).first().waitFor()
    await byRole('button', 'Zurück', page).first().click()
    await page
      .getByRole('navigation')
      .getByRole('button', { name: /^Projekte/ })
      .click()

    const ways = waysOn(page)
    /** `begin` läuft schon in der Aufzeichnung. */
    const phase = async (/** @type {string} */ name, begin = () => {}) => {
      await record('core.start-recording')
      begin()
      const times = await measureWays(ways, rounds)
      return { name, ways: times, recording: await record('core.stop-recording') }
    }
    const quiet = await phase('In Ruhe')
    const rest = keepChatsWorking()
    const busy = await phase('Unter Last').finally(rest)

    const phases = [quiet, busy, await phase('Während Worktrees dazukommen', addWorktrees)]
    expect(missingParts(phases), 'Was der Messung fehlt').toEqual([])
    const commit = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: import.meta.dirname, encoding: 'utf8' }).trim()
    const report = performanceReport(
      { commit, project: size, phases },
      { platform: process.platform, cores: cpus().length, memoryBytes: totalmem() }
    )
    await writeFile(`${out}.json`, `${JSON.stringify(report, null, 2)}\n`)
    await writeFile(`${out}.md`, `${reportText(report)}\n`)
    console.log(reportText(report))
  })
})
