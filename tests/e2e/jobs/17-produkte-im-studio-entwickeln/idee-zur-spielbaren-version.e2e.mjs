import { expect, find, findAll, test, waitUntil } from '../../support/harness.mjs'
import { host } from '../../support/driver.mjs'
import { nordlicht } from '../../support/nordlicht.mjs'
import { sidebarTab, withDialogs } from '../../support/shared.mjs'

const feedback = 'Bitte ohne Rückfrage wechseln und den Entwurf behalten'
const changeFile = "document.querySelector('#switch').click()"
const readFile = "document.querySelector('h1').innerText"
const draft = "document.querySelector('textarea').value"

// Nur der im Fenster eingehängte Gast zählt, auch wenn ein anderer Tab weiterlebt.
async function play(version) {
  const id = await waitUntil(
    async () => {
      for (const guest of await host.browser.guests()) {
        if (!guest.url.startsWith('minimap-studio://page/')) continue
        if (!(await host.browser.act(guest.id, 'bounds'))) continue
        if ((await host.browser.run(guest.id, 'document.title')) === 'Dateiwechsel v' + version) return guest.id
      }
      return undefined
    },
    { timeoutMsg: 'Studio zeigt v' + version + ' nicht.' }
  )
  const run = (script) => host.browser.run(Number(id), script)
  await run(draft + " = 'Mein Entwurf'")
  await run(changeFile)
  return run
}

async function expectQuestion(start) {
  const run = await play(1)
  expect(await run(readFile)).toBe('A.txt')
  expect(await run("document.querySelector('dialog[open]')?.innerText")).toContain('Entwurf verwerfen?')
  if (start !== undefined)
    console.log('Ersatz-CLI, Start bis zur Rückfrage in v1 (ms)', Math.round(performance.now() - start))
  await run("document.querySelector('#discard').click()")
  expect(await run(readFile)).toBe('B.txt')
  await run(changeFile)
  expect(await run(draft)).toBe('')
}

async function expectRetainedDraft() {
  const run = await play(2)
  expect(await run(readFile)).toBe('B.txt')
  expect(await run(draft)).toBe('')
  await run(changeFile)
  expect(await run(readFile)).toBe('A.txt')
  expect(await run(draft)).toBe('Mein Entwurf')
}

nordlicht(({ openProject }) => {
  test('Studio fragt in v1 nach und behält in v2 den Entwurf beim Dateiwechsel', async () => {
    await openProject()
    await sidebarTab('studio').click()
    await find('.studio-panel [data-idea-open]').click()
    const input = find('[data-idea-input]')
    const submit = find('[data-idea-submit]')
    const versions = findAll('[data-idea-version]')
    await withDialogs(async ({ message }) => {
      await message.resolveWith(1)
      await input.fill('Datei verlassen, während noch ungespeicherte Änderungen vorliegen')
      await expect(find('[data-idea-research]')).not.toBeChecked()
      await find('[data-idea-research]').check()
      const start = performance.now()
      await submit.click()
      await expectQuestion(start)
      expect(await message.calls()).toHaveLength(1)
      await expect(find('[data-idea-research-status]')).toContainText('Recherche abgeschlossen')
      await input.fill(feedback)
      await find('[data-idea-insight]').click()
      await expect(input).toHaveValue(/Gegenprobe mit zwei Dateien/)
      const annotated = await input.inputValue()

      await message.resolveWith(0)
      await submit.click()
      await expect(find('[data-idea-status]')).toContainText('Nicht freigegeben')
      await expect(input).toHaveValue(annotated)
      await expect(versions).toHaveCount(1)
      await message.resolveWith(1)
      const retry = performance.now()
      await submit.click()
      await expectRetainedDraft()
      console.log('Ersatz-CLI, Feedback bis zur Rückkehr in v2 (ms)', Math.round(performance.now() - retry))

      await expect(versions).toHaveCount(2)
      await expect(versions.last()).toContainText(feedback)
      await versions.first().click()
      await expectQuestion()
      await versions.last().click()
      await expectRetainedDraft()
    })
  })
})
