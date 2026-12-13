import { expect, test } from '@playwright/test'

for (const { lang, width, label, copy, reply, remove, latest } of [
  {
    lang: 'de',
    width: 980,
    label: 'Nachricht',
    copy: 'Kopieren',
    reply: 'Antworten',
    remove: 'Antwortbezug entfernen',
    latest: 'Zur neuesten Nachricht'
  },
  {
    lang: 'en',
    width: 310,
    label: 'Message',
    copy: 'Copy',
    reply: 'Reply',
    remove: 'Remove reply reference',
    latest: 'Jump to latest message'
  }
]) {
  test('Native Session mit Tastatur · ' + lang, async ({ page }) => {
    await page.setViewportSize({ width, height: 520 })
    await page.goto('/?view=native&lang=' + lang)
    const field = page.getByRole('textbox', { name: label })
    await expect(field).toBeVisible()
    const button = (name) => page.getByRole('button', { name, exact: true }).first()
    const history = page.getByRole('region').last()
    await history.focus()
    await page.keyboard.press('Home')
    await expect(button(latest)).toBeVisible()
    await button(latest).focus()
    await page.keyboard.press('Enter')
    await expect(button(latest)).toHaveCount(0)
    await button(copy).focus()
    await page.keyboard.press('Enter')
    await expect(button(lang === 'de' ? 'Kopiert' : 'Copied')).toBeVisible()
    await button(reply).focus()
    await page.keyboard.press('Enter')
    await expect(field).toBeFocused()
    await button(remove).focus()
    await page.keyboard.press('Enter')
    await expect(field).toBeFocused()
    await field.fill('Beispiel')
    await page.keyboard.press('Shift+Enter')
    await page.keyboard.type('Test')
    await expect(field).toHaveValue('Beispiel\nTest')
    await page.keyboard.press('Enter')
    await expect(page.getByText('Nachricht im Testfenster empfangen.')).toBeVisible()
    await expect(field).toHaveValue('')
    expect(await page.locator('.native-chat').evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0)
  })
}
test('Eingabeleiste hält Ordner, Modell, Aufwand und Senden in einer Zeile', async ({ page }, info) => {
  await page.goto('/?view=native&lang=en')
  const form = page.locator('.native-chat footer form')
  const actions = form.locator('.actions')
  await expect(actions.locator('.effort')).toBeVisible()
  for (const width of [590, 380, 310, 1050]) {
    await page.setViewportSize({ width, height: 600 })
    await expect(actions.locator('.selection')).toBeVisible()
    expect(await actions.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1)
    expect(await actions.evaluate((el) => el.clientHeight)).toBeLessThanOrEqual(32)
    await page.locator('.native-chat footer').screenshot({ path: info.outputPath('composer-' + width + '.png') })
  }
  await actions.locator('.folder').click()
  await expect(page.getByRole('dialog')).toContainText('/nordlicht')
  await page.keyboard.press('Escape')
  await actions.locator('.effort').click()
  await page.getByRole('dialog').locator('select').selectOption('high')
  await page.keyboard.press('Escape')
  await expect(actions.locator('.effort')).toContainText('high')
  await form.locator('textarea').fill('Review')
  await form.getByRole('button', { name: 'Send', exact: true }).click()
  await expect(form.locator('textarea')).toHaveValue('')
})
test('Kontext und Schreibmarke bei zwei Fensterbreiten', async ({ page }, testInfo) => {
  await page.goto('/?view=native')
  const field = page.getByRole('textbox', { name: 'Nachricht' })
  await expect(page.getByRole('button', { name: /Modell und Aufwand/ })).toBeVisible()
  for (const width of [1280, 1030]) {
    await page.setViewportSize({ width, height: 760 })
    await field.click()
    await expect(field).toBeFocused()
    await expect(field).toHaveCSS('outline-style', 'none')
    await page.screenshot({ path: testInfo.outputPath('native-' + width + '.png') })
    await page.keyboard.press('Tab')
    await page.keyboard.press('Shift+Tab')
    await expect(field).toBeFocused()
    await expect(field).toHaveCSS('outline-style', 'solid')
    const context = page.getByRole('button', { name: 'Kontext' })
    await context.focus()
    await page.keyboard.press('Enter')
    await expect(page.getByRole('dialog')).toContainText('Nächster Auftrag')
    await page.keyboard.press('Escape')
    await expect(context).toBeFocused()
    await page.getByRole('button', { name: /Berechtigungen/ }).click()
    await expect(page.getByRole('radio', { name: 'Mit Freigabe' })).toBeDisabled()
    await page.keyboard.press('Escape')
  }
})
