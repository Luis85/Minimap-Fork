// Job 18 „Vom Handy aus weiterarbeiten“, Use Case 13 (job.md, remote-control/569).
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { byRole, expect, test } from '../../support/harness.mjs'
import { nordlicht } from '../../support/nordlicht.mjs'
import { project } from '../../support/shared.mjs'
import { environment, pairPhone, shareComputer, useStartState } from './ausgangslage.mjs'

const roadmap = 'docs/ueberblick/roadmap.md'
const files = {
  [roadmap]: `# Roadmap

## Jetzt

### Erstes Release 0.1.0

**Warum:** Die ersten Tester wollen Nordlicht ausprobieren.

**Fertig, wenn:** Die Installation klappt auch offline.

**Release:** 0.1.0

**Wartet auf:** Freigabe der Testversion

**Entschieden:** 2027-01-01 · Kim

### Zuletzt geöffnete Projekte

**Entschieden:** 2027-01-01 · Kim

## Danach

### Projekte anheften

## Nicht

### Eigener Editor
`,
  '.scratch/versand/spec.md': '# Versand\n',
  '.scratch/versand/issues/01-paket.md': '# 01: Paket\n\n**Type:** task\n\n**Status:** resolved\n',
  '.scratch/versand/issues/02-test.md':
    '---\nstage: verify\n---\n# 02: Installation\n\n**Type:** task\n\n**Status:** claimed\n',
  '.scratch/releases/plan/0.1.0.md':
    '---\nschema_version: 1\nversion: "0.1.0"\nstatus: "in-progress"\nscope:\n  - ticket: "versand/01"\n  - ticket: "versand/02"\n---\n'
}

nordlicht(({ restartAndOpenProject }) => {
  test.describe('Vom Handy aus weiterarbeiten › Die Roadmap lesen', () => {
    useStartState()
    test.afterEach(async () => {
      for (const file of Object.keys(files)) await rm(join(project, file), { force: true })
    })

    // 1. In Nordlicht das Handy koppeln, ohne ihm weitere Rechte zu geben.
    // 2. Backlog → Roadmap bei 320 px → Release mit Abnahme und Wartegrund, darunter ein Vorschlag.
    // 3. Release antippen → die Entscheidung mit Datum und Person. Die Datei bleibt gleich.
    test('Die Roadmap zeigt, worauf das Release wartet und wer es beschlossen hat', async () => {
      test.setTimeout(120_000)
      for (const [file, text] of Object.entries(files)) {
        await mkdir(dirname(join(project, file)), { recursive: true })
        await writeFile(join(project, file), text)
      }
      await restartAndOpenProject(environment)
      const phone = await pairPhone(await shareComputer())
      const { page } = phone
      await page.setViewportSize({ width: 320, height: 720 })
      await page
        .getByRole('navigation')
        .getByRole('button', { name: /^Backlog/ })
        .click()
      const view = byRole('combobox', 'Ansicht', page)
      await expect(view.getByRole('option', { name: 'Roadmap' })).toHaveCount(1)
      await view.selectOption('roadmap')
      const release = byRole('button', /Erstes Release/, page)
      await expect(release).toContainText('1 von 2 geschlossen')
      await expect(release).toContainText('1 zur Abnahme')
      await expect(release).toContainText('Wartet auf Freigabe der Testversion')
      await expect(release).toBeInViewport({ ratio: 1 })
      await expect(byRole('button', /Projekte anheften/, page)).toContainText('Vorschlag')
      await expect(page.getByText(/Entschieden am/)).toBeHidden()
      await expect(view).toBeInViewport({ ratio: 1 })
      expect(await release.evaluate((card) => card.scrollWidth - card.clientWidth)).toBe(0)
      await release.click()
      await expect(page.getByRole('dialog')).toContainText('Entschieden am 2027-01-01 von Kim')
      expect(await readFile(join(project, roadmap), 'utf8')).toBe(files[roadmap])
      expect(phone.errors()).toEqual([])
    })
  })
})
