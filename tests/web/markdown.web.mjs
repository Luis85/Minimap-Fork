// Die echte Dateivorschau im Browser, einschließlich des Workers und der Inhalte aus fixtures/markdown.
import { expect, test } from '@playwright/test'

test('Workspace: Lesefläche in schmalen und breiten Feldern', async ({ page }) => {
  await page.setViewportSize({ width: 1840, height: 900 })
  await page.goto('/')
  await page.getByRole('treeitem', { name: 'docs', exact: true }).click()
  await page.getByRole('treeitem', { name: 'leseprobe.md' }).click()
  const preview = page.locator('.file-preview')
  const article = preview.locator('article[data-profile="file"]')
  await expect(article.locator('h1').first()).toHaveText('Am Fluss')
  await expect(article).toHaveCSS('font-size', '15px')
  await expect(article).toHaveCSS('line-height', '22.8px')
  await expect(article).toHaveCSS('padding-top', '24px')
  for (const [level, size] of ['30px', '22.5px', '18.75px', '16.875px'].entries()) {
    const heading = article.locator('h' + (level + 1)).first()
    await expect(heading).toHaveCSS('font-size', size)
    await expect(heading).toHaveCSS('border-bottom-width', '0px')
  }
  for (const width of [320, 1280]) {
    const style = await page.addStyleTag({ content: '.file-preview { width: ' + width + 'px; }' })
    await expect(preview).toHaveCSS('width', width + 'px')
    const body = preview.locator('.body').first()
    const field = await body.evaluate((element) => [element.clientWidth, element.scrollWidth])
    expect(field[0]).toBe(field[1])
    expect(await article.evaluate((element) => element.offsetWidth)).toBe(field[0])
    for (const selector of ['table', 'pre']) {
      const block = article.locator(selector).last()
      expect(await block.evaluate((element) => element.scrollWidth > element.clientWidth)).toBe(true)
      await expect(block).toHaveCSS('overflow-x', 'auto')
    }
    await style.evaluate((element) => element.remove())
  }
})
