import { randomUUID } from 'node:crypto'
import { readdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { expect, find } from '../../support/harness.mjs'
import { project, sidebarTab } from '../../support/shared.mjs'

// Die Suite behält frühere Versionen im Projekt und Notizen im App-Profil.
export async function beginFeedback(prefix = 'Entwurf behalten') {
  const id = randomUUID()
  const idea = 'Datei verlassen ' + id
  const draft = prefix + ' ' + id
  await sidebarTab('studio').click()
  await find('.studio-panel [data-idea-open]').click()
  const fresh = find('.ideas .selected button')
  if (await fresh.isVisible()) await fresh.click()
  const input = find('[data-idea-input]')
  const submit = find('[data-idea-submit]')
  const current = find('[data-idea-version][aria-current="true"]')
  await input.fill(idea)
  await submit.click()
  await expect(current).toContainText(idea)
  const firstTab = await activeTabId()
  await input.fill(draft)
  await find('[data-research-open]').click()
  async function finish(feedback) {
    const saved = await savedFeedback(idea, feedback)
    const secondTab = await activeTabId()
    expect(secondTab).not.toBe(firstTab)
    // Nur die beiden eigenen Tabs schließen. Ihre Versionen bleiben im Projekt.
    for (const tabId of [firstTab, secondTab]) {
      const tab = find(`.tabbar .btab[data-tab="${tabId}"]`)
      await tab.locator('button').click()
      await expect(tab).toHaveCount(0)
    }
    return saved
  }
  return { id, idea, draft, current, input, submit, finish }
}

async function activeTabId() {
  const id = await find('.tabbar .btab[aria-selected="true"]').getAttribute('data-tab')
  if (!id) throw new Error('Aktiver Prototyp-Tab fehlt')
  return id
}

async function savedFeedback(idea, feedback) {
  await expect(find('[data-idea-version][aria-current="true"]')).toContainText(feedback)
  const folder = join(project, '.minimap', 'studio', 'ideas')
  const saved = []
  for (const dir of await readdir(folder, { withFileTypes: true })) {
    if (!dir.isDirectory()) continue
    const raw = await readFile(join(folder, dir.name, 'version.json'), 'utf8').catch(() => undefined)
    if (!raw?.includes(idea)) continue
    const { version } = JSON.parse(raw)
    if (version.idea === idea) saved.push(version)
  }
  expect(saved).toHaveLength(2)
  const first = saved.find((item) => !item.parent)
  expect(first).toBeDefined()
  const next = saved.find((item) => item.parent === first.id)
  expect(next?.feedback).toBe(feedback)
  return JSON.stringify(saved)
}

export async function savedNote(text) {
  const detail = find('[data-research-detail]')
  await expect(detail).toContainText(text)
  const id = await detail.getAttribute('data-research-detail')
  if (!id) throw new Error('Kennung der Notiz fehlt')
  return id
}
