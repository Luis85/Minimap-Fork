import { expect, find, test } from '../support/harness.mjs'
import { nordlicht } from './support/nordlicht.mjs'
import { withDialogs } from './support/shared.mjs'
import { beginFeedback, savedFeedback, savedNote } from './support/research-feedback.mjs'

const insight = 'Bitte ohne Rückfrage wechseln'

async function recordInsight(marker) {
  await find('[data-research-new]').click()
  await find('[data-research-kind]').selectOption('observation')
  await find('[data-research-source]').fill('B-02')
  await find('[data-research-text]').fill(marker)
  await find('[data-research-save]').click()
  const note = await savedNote(marker)
  await find('[data-research-list]').click()
  await find('[data-insight-new]').click()
  await find(`[data-insight-source="${note}"]`).check()
  await find('[data-insight-text]').fill(insight)
  await find('[data-insight-save]').click()
  await expect(find('[data-insight-detail]')).toContainText(marker)
}

nordlicht(({ openProject }) => {
  test('B-02 bleibt lokal, v2 erhält nur das bestätigte Feedback', async () => {
    test.setTimeout(90000)
    await openProject()
    await withDialogs(async ({ message }) => {
      await message.resolveWith(1)
      const { id, idea, draft, current, input, submit } = await beginFeedback()
      const marker = 'Quelle-' + id
      await recordInsight(marker)
      await find('[data-transfer-open]').click()
      await expect(find('[data-transfer-preview]')).not.toContainText(marker)
      await find('[data-transfer-confirm]').click()
      const feedback = draft + '\n' + insight
      await expect(input).toHaveValue(feedback)
      expect(await message.calls()).toHaveLength(1)
      await message.resolveWith(0)
      await submit.click()
      await expect(find('[data-idea-status]')).toContainText('Nicht freigegeben')
      await expect(input).toHaveValue(feedback)
      await expect(current).toContainText(idea)
      await message.resolveWith(1)
      await submit.click()
      expect(await savedFeedback(idea, feedback)).not.toContain(marker)
    })
  })
})
