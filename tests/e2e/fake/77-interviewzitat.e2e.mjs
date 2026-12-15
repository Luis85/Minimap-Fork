import { expect, find, test } from '../support/harness.mjs'
import { nordlicht } from './support/nordlicht.mjs'
import { withDialogs } from './support/shared.mjs'
import { beginFeedback, savedFeedback, savedNote } from './support/research-feedback.mjs'

const quote = 'Überblick\nfür März'

async function transfer(source) {
  await find('[data-research-new]').click()
  await find('[data-research-kind]').selectOption('interview')
  await find('[data-research-source]').fill('Kürzel77')
  await find('[data-research-text]').fill(source)
  await find('[data-research-save]').click()
  const note = await savedNote(source)
  await find('[data-quote-body]').evaluate((node) => {
    const text = node.firstChild
    const selection = document.getSelection()
    if (!text || !selection) throw new Error('Textauswahl fehlt')
    const start = (text.textContent ?? '').indexOf('ANFANG77') + 8
    selection.setBaseAndExtent(text, start, text, (text.textContent ?? '').length - 6)
  })
  await find('[data-transfer-open]').click()
  await expect(find('[data-transfer-preview] p')).toHaveText(quote)
  await find('[data-transfer-confirm]').click()
  return note
}

nordlicht(({ openProject }) => {
  for (const remove of [false, true]) {
    test(
      remove ? 'Entferntes Zitat bleibt aus der Version' : 'Nur der markierte Wortlaut gelangt in die Version',
      async () => {
        test.setTimeout(90000)
        await openProject()
        await withDialogs(async ({ message }) => {
          await message.resolveWith(1)
          const { id, idea, draft, input, submit } = await beginFeedback('Bitte ohne Rückfrage wechseln')
          const source = id + 'ANFANG77' + quote + 'ENDE77'
          const note = await transfer(source)
          await expect(input).toHaveValue(draft + '\n' + quote)
          expect(await message.calls()).toHaveLength(1)
          const expected = remove ? draft : draft + '\n' + quote
          if (remove) await input.fill(draft)
          await submit.click()
          expect(await savedFeedback(idea, expected)).not.toMatch(/ANFANG77|ENDE77|Kürzel77/)
          await find('[data-research-open]').click()
          await find(`[data-research-note="${note}"]`).click()
          await expect(find('[data-quote-body]')).toHaveText(source)
        })
      }
    )
  }
})
