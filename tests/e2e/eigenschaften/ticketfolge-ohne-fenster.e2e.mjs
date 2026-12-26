// Eigenschaft: Die Folge der Hypothese im Plan „Zielarchitektur“ (E97, workflow-board/68) läuft über die CLI gegen einen
// Kern ohne Fenster: Ticket anlegen, Ticket verschieben, Board lesen. Jede Wirkung steht am Board und in genau einer
// Datei, und nie geht ein Fenster auf, mit und ohne Anzeige. Den Auslöser setzt ein Terminal, kein Fenster der App;
// darum hier und in keinem Job. Was die Rückfrage im Terminal erteilt und was nicht, hält
// `rueckfrage-ohne-fenster.e2e.mjs`; Eingaben und Gründe der drei Operationen prüfen
// tests/unit/main/app/board-operations.test.ts und tests/unit/main/ipc/routes/workflow.board-operations.test.ts.
import { cp, mkdir, readdir, readFile } from 'node:fs/promises'
import { join, relative, resolve, sep } from 'node:path'
import { expect, test } from '@playwright/test'
import { canLackDisplay, canOpenWindows, serveProfile, rootWithoutSandbox } from '../support/serve-terminal.mjs'

const ready = { timeout: 30_000 }
const displays = [...(canOpenWindows ? [true] : []), ...(canLackDisplay ? [false] : [])]
const tracker = resolve(import.meta.dirname, '../../../fixtures/workflow-tracker/tracker')

/** Jede Datei unter `folder` mit ihrem Text. @param {string} folder @returns {Promise<Record<string, string>>} */
async function filesIn(folder) {
  const entries = await readdir(folder, { recursive: true, withFileTypes: true })
  const paths = entries.filter((entry) => entry.isFile()).map((entry) => join(entry.parentPath, entry.name))
  const read = paths.map(async (path) => [relative(folder, path).split(sep).join('/'), await readFile(path, 'utf8')])
  return Object.fromEntries(await Promise.all(read))
}

for (const display of displays)
  test.describe(`Eigenschaft › Ticketfolge ohne Fenster › ${display ? 'mit' : 'ohne'} Anzeige`, () => {
    if (rootWithoutSandbox) return
    /** @type {Awaited<ReturnType<typeof serveProfile>>} */
    let profile
    test.beforeEach(async () => {
      profile = await serveProfile({ display })
    })
    test.afterEach(() => profile.close())

    /** Ein Aufruf wie aus einem zweiten Terminal; ergibt die Hülle der Antwort. @param {...string} args */
    const ask = async (...args) => JSON.parse((await profile.run(...args, '--json')).stdout)

    /** Die Fenster und verborgenen Seiten jetzt, und wie viele Fenster seit `watchWindows` je entstanden. */
    const windows = async () => ({
      open: await profile.pages(),
      everOpened: await profile.inCore('return globalThis.__windowsOpened')
    })
    /** Zählt im Kern jedes Fenster ab jetzt, auch eins, das zwischen zwei Blicken auf- und wieder zugeht. */
    const watchWindows = () =>
      profile.inCore(`
        globalThis.__windowsOpened = windows().length
        electron.app.on('browser-window-created', () => void globalThis.__windowsOpened++)`)
    const none = { open: 0, everOpened: 0 }

    test('Ticket anlegen, verschieben und das Board lesen, nur über die CLI', async () => {
      const folder = join(profile.root, 'arbeit')
      await mkdir(folder)
      await cp(tracker, join(folder, '.scratch'), { recursive: true })
      const before = await filesIn(folder)

      const terminal = profile.serve({ folders: [folder] })
      const fields = { title: 'Kauf auf Rechnung', type: 'task', description: 'Firmen zahlen auf Rechnung.' }
      const flags = Object.entries({ feature: 'terminal', ...fields }).flatMap(([name, value]) => [`--${name}`, value])
      const create = () => ask('board', 'create-ticket', ...flags)

      await test.step('Der Kern ist bereit und hat kein Fenster', async () => {
        await expect.poll(terminal.text, ready).toContain('Kern bereit')
        await watchWindows()
        expect(await windows()).toEqual(none)
      })

      await test.step('Der erste schreibende Aufruf fragt im Terminal; 15m erteilt „Steuern“', async () => {
        const said = await profile.runInTerminal('token', 'create', '--folder', folder, '--name', 'Skript')
        profile.callWith(/mmc_[\w-]{43}/.exec(said.text)?.[0] ?? '')
        expect(await create()).toMatchObject({ ok: false, reason: 'access-pending' })
        await expect.poll(terminal.text).toContain('Client: Skript')
        terminal.type('15m\r')
        await expect.poll(terminal.text).toContain('Zugriff erteilt')
        expect(await filesIn(folder)).toEqual(before)
      })

      const path = '.scratch/terminal/issues/13-kauf-auf-rechnung.md'
      const place = { ticket: path, feature: 'terminal', number: '13' }

      const created = await test.step('Ticket anlegen: eine neue Datei, sonst ändert sich nichts', async () => {
        const reply = await create()
        expect(reply).toMatchObject({ ok: true, result: place })
        const files = await filesIn(folder)
        const { [path]: text, ...others } = files
        expect(others).toEqual(before)
        expect(text).toContain(`# 13: ${fields.title}\n`)
        expect(text).toContain(fields.description)
        expect(text).toContain('**Status:** needs-triage')
        expect(await windows()).toEqual(none)
        return reply.result
      })

      /** @param {string} revision @param {string} to @param {string} value */
      const move = (revision, to, value) =>
        ask('board', 'move-ticket', '--ticket', path, '--revision', revision, `--${to}`, value)

      const moved = await test.step('Ticket verschieben: erst aus der Triage, dann in eine Spalte', async () => {
        const freed = await move(created.revision, 'status', 'ready-for-agent')
        expect(freed).toMatchObject({ ok: true, result: { status: 'ready-for-agent', column: 'ready' } })
        const reply = await move(freed.result.revision, 'column', 'build')
        expect(reply).toMatchObject({ ok: true, result: { status: 'ready-for-agent', column: 'build' } })
        const { [path]: text, ...others } = await filesIn(folder)
        expect(others).toEqual(before)
        expect(text).toContain('**Status:** ready-for-agent')
        expect(text).toMatch(/^---\nstage: build\n---\n/)
        expect(await windows()).toEqual(none)
        return reply.result
      })

      await test.step('Board lesen: Das Ticket steht in seiner neuen Spalte, neben den alten', async () => {
        const { ok, result } = await ask('board', 'show')
        expect(ok).toBe(true)
        expect(result.columns.map((/** @type {{ id: string }} */ { id }) => id)).toContain('build')
        const tickets = result.tickets.map((/** @type {{ ticket: string }} */ { ticket }) => ticket)
        expect(tickets).toContain('.scratch/terminal/issues/04-grundlage.md')
        const { title, type } = fields
        expect(result.tickets).toContainEqual(
          expect.objectContaining({
            ...place,
            title,
            type,
            status: 'ready-for-agent',
            column: 'build',
            revision: moved.revision
          })
        )
        expect(await windows()).toEqual(none)
      })

      // Ohne Anzeige kann keins aufgehen. Mit ihr zeigt der zweite Start, dass beide Zählungen eins fänden.
      if (display)
        await test.step('Gegenprobe der Zählung: Öffnet der Nutzer die App, zählt genau ein Fenster', async () => {
          await profile.openApp()
          await expect.poll(windows, ready).toEqual({ open: 1, everOpened: 1 })
        })
    })
  })
