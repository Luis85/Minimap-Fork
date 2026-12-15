import { expect, find, test } from '../support/harness.mjs'
import { nordlicht } from './support/nordlicht.mjs'
import { withDialogs } from './support/shared.mjs'

nordlicht(({ openProject, restartAndOpenProject }) => {
  test('Interview lokal fortsetzen und denselben Anbieter einmal freigeben', async () => {
    test.setTimeout(90_000)
    await openProject()
    const idea = 'Ideen direkt im Arbeitsfluss festhalten'
    const answer = 'Erster Versuch mit der schmalen Ansicht'
    await find('[data-ideate-global]').click()
    const input = find('[data-interview-input]')
    await expect(input).toBeFocused()
    await withDialogs(async ({ message }) => {
      await message.resolveWith(0)
      await input.fill(idea)
      await input.press('Enter')
      await expect(find('[data-section="idea"]')).toContainText(idea)
      await message.resolveWith(1)
      await find('[data-interview-retry]').click()
      await expect(find('.studio-interview [role="log"]')).toContainText('Welche Richtung möchtest du verfolgen?')
      await input.fill('Später sortieren')
      await input.press('Enter')
      await expect(find('.studio-interview [role="log"]')).toContainText('Was ist heute das Problem?')
      expect(await message.calls()).toHaveLength(2)
    })
    await input.fill(answer)
    await find('[data-edit="idea"]').click()
    await find('[data-interview-editor]').fill('Ideen beim Wechsel festhalten')
    await find('[data-interview-save]').click()
    await expect(input).toHaveValue(answer)
    await restartAndOpenProject()
    await find('[data-ideate-global]').click()
    await find('[data-interview-resume]').click()
    await expect(find('[data-section="idea"]')).toContainText('Ideen beim Wechsel festhalten')
    await expect(find('.studio-interview [role="log"]')).toContainText(idea)
    await expect(find('[data-interview-input]')).toHaveValue(answer)
  })
})
