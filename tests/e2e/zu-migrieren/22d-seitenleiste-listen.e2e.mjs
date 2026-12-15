// Listen der Seitenleiste unter Workspace und Feature Backlog (app-rahmen/70): Feature Backlog im Ribbon wählen
// und ein Feature aus der Seitenleiste öffnen; das offene Feature trägt `aria-current`. Die Hilfen stehen in
// support/session-tree.mjs.
import { mkdir, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { expect, find, restartApp, test } from '../support/harness.mjs'
import { choose, openProject, project } from '../support/session-tree.mjs'

const feature = join(project, '.scratch', 'listen')
const panel = () => find('#sidebar-panel-features')
const row = (title) => find(`li[data-key]*=${title}`, panel())

test.describe('Seitenleiste: Feature Backlog (app-rahmen/70)', () => {
  test.beforeAll(async () => {
    await mkdir(join(feature, 'issues'), { recursive: true })
    await writeFile(join(feature, 'spec.md'), '---\ndescription: "Test der Listen."\n---\n# Listen\n')
    await writeFile(join(feature, 'issues', '01-liste.md'), '# 01: Liste\n\n**Status:** ready-for-agent\n')
    await writeFile(join(feature, 'issues', '02-zeile.md'), '# 02: Zeile\n\n**Status:** ready-for-agent\n')
    // Die Datei davor ließ das Fenster der Umgebung offen; nach dem Neustart steht die Startseite da.
    await restartApp()
    await openProject()
  })

  test.afterAll(async () => {
    await rm(feature, { recursive: true, force: true })
    // Der Bereich bleibt im Profil: Dateien wieder einstellen, damit die Fälle danach nicht betroffen sind.
    await choose('explorer')
  })

  test('Feature Backlog im Ribbon wählen, ein Feature in der Seitenleiste öffnet sein Board', async () => {
    await choose('features')
    await expect(panel()).toBeVisible()
    await expect(row('Listen')).toBeVisible()
    // Ohne laufende Session steht rechts die Zahl der Tickets; Vorleser hören sie als Wort.
    await expect(row('Listen')).toHaveAttribute('aria-label', 'Listen, 2 Tickets')
    await expect(row('Listen')).not.toHaveAttribute('aria-current')
    await row('Listen').click()
    await expect(find('section.board-page')).toBeVisible()
    await expect(row('Listen')).toHaveAttribute('aria-current', 'true')
    // Ein Tabstopp: Die Liste beginnt am offenen Feature.
    await expect(row('Listen')).toHaveAttribute('tabindex', '0')
  })
})
