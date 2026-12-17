import { createHash, randomUUID } from 'node:crypto'
import { readdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { host } from '../../support/driver.mjs'
import { e2eRoot, expect, find, findAll, page, test, waitUntil } from '../../support/harness.mjs'
import { nordlicht } from '../../support/nordlicht.mjs'
import { project, sidebarTab, withDialogs } from '../../support/shared.mjs'

const source = 'B-02'
const feedback = 'Den Wechsel direkt bestätigen'
const idea = 'Datei verlassen und Änderungen behalten'
const pool = join(e2eRoot, 'profile', 'research-pool.json')

// Auch eine Änderung an einer vorhandenen Projektdatei soll auffallen.
async function projectFiles() {
  const files = new Map()
  for (const entry of await readdir(project, { recursive: true, withFileTypes: true })) {
    if (!entry.isFile()) continue
    const path = join(entry.parentPath, entry.name)
    files.set(
      path,
      createHash('sha256')
        .update(await readFile(path))
        .digest('hex')
    )
  }
  return files
}

async function prepareFeedback() {
  await sidebarTab('studio').click()
  await find('.studio-panel [data-idea-open]').click()
  const draft = find('[data-idea-input]')
  await draft.fill(idea)
  await withDialogs(async ({ message }) => {
    await message.resolveWith(1)
    await find('[data-idea-submit]').click()
    await expect(find('[data-idea-version][aria-current="true"]')).toContainText(idea)
  })
  await draft.fill(feedback)
  return waitUntil(async () => {
    const guest = (await host.browser.guests()).find(({ url }) => url.startsWith('minimap-studio://page/'))
    if (guest && (await host.browser.act(guest.id, 'bounds'))) return guest.id
    return undefined
  })
}

async function createObservation(text) {
  await find('[data-research-new]').press('Enter')
  const kind = find('[data-research-kind]')
  await kind.press('b')
  await expect(kind).toHaveValue('observation')
  const keyboard = page().keyboard
  await keyboard.press('Tab')
  await expect(find('[data-research-source]')).toBeFocused()
  await keyboard.type(source)
  await keyboard.press('Tab')
  await expect(find('[data-research-text]')).toBeFocused()
  await keyboard.type(text)
  await find('[data-research-save]').press('Enter')
  const detail = find('[data-research-detail]')
  await expect(detail).toContainText(text)
  const id = await detail.getAttribute('data-research-detail')
  expect(id).toBeTruthy()
  return id
}

nordlicht(({ openProject, restartAndOpenProject }) => {
  test('Research bewahrt das Feedback und öffnet die lokale Beobachtung nach Neustart ohne Freigabedialog', async () => {
    // Zwei vollständige App-Starts und der Vergleich aller Projektdateien.
    test.setTimeout(90_000)
    await openProject()
    const guest = await prepareFeedback()
    const before = await projectFiles()
    const marker = randomUUID()
    const text = `Nach zwei Sekunden scannt P-02 erneut.\nPrüfzeichen ${marker}`
    let id
    await withDialogs(async ({ message }) => {
      await find('[data-research-open]').click()
      id = await createObservation(text)
      expect(await readFile(pool, 'utf8')).toContain(marker)
      await find('[data-research-back]').click()
      await expect(find('[data-idea-input]')).toHaveValue(feedback)
      await expect(find('[data-idea-version][aria-current="true"]')).toContainText(idea)
      expect(await host.browser.act(Number(guest), 'bounds')).toBeTruthy()
      expect(await projectFiles()).toEqual(before)
      expect(await message.calls()).toHaveLength(0)
    })

    await restartAndOpenProject()
    await sidebarTab('studio').click()
    await withDialogs(async ({ message }) => {
      await find('[data-research-open]').click()
      await find('[data-research-filter]').selectOption('unassigned')
      await expect(findAll('[data-research-note]')).toHaveCount(1)
      await find(`[data-research-note="${id}"]`).click()
      const detail = find(`[data-research-detail="${id}"]`)
      await expect(detail).toContainText(source)
      await expect(detail).toContainText('Beobachtung')
      expect(await detail.textContent()).toContain(text)
      expect(await projectFiles()).toEqual(before)
      expect(await message.calls()).toHaveLength(0)
    })
  })
})
