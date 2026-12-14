import { expect, find, findAll, inPage, keys, page, test, waitUntil } from '../support/harness.mjs'
import { confirmParallel, environmentReady } from '../support/shared.mjs'
import { nordlicht } from '../support/nordlicht.mjs'

const kept = () => inPage(() => window.minimap.shell.kept())
const output = () =>
  inPage(() => {
    const buffer = document.querySelector('.shell-pane .stage .host')?.minimapTerminal?.buffer.active
    if (!buffer) return ''
    return Array.from({ length: buffer.length }, (_, index) => buffer.getLine(index)?.translateToString(true)).join('')
  })

async function enter() {
  await find('.shell-terminal .xterm-helper-textarea').focus()
  await keys('Enter')
}

// Nur die experimentelle Freigabe umschalten. Keine Datei oder Anmeldung vorgeben.
async function direct(enabled) {
  return inPage(async (direct) => {
    const api = window.minimap.providers
    const { value } = await api.preferences()
    const { file: _file, last: _last, ...expected } = value
    const result = await api.savePreferences({ ...expected, direct, expected, confirm: true })
    if ('reason' in result) throw new Error(result.reason)
    return result.value.direct
  }, enabled)
}

nordlicht(({ openProject }) => {
  test('Codex-Terminal übernimmt den Auftrag als ein Argument und behält die PTY beim Neuladen', async () => {
    await openProject()
    const before = await inPage(() => window.minimap.providers.preferences())
    expect(before.value).toMatchObject({
      direct: false,
      remember: false,
      primary: { instanceId: 'claude', kind: 'terminal' },
      folder: null
    })
    const prompt = '--model "A B" & %PATH%'
    try {
      expect(await direct(true)).toBe(true)
      await find('.new-actions > button.new-options').click()
      const dialog = find('dialog.new-session-dialog')
      await expect(dialog.locator('select.session-provider')).toHaveValue('claude')
      await dialog.locator('select.session-provider').selectOption('codex')
      await expect(dialog.locator('select.session-kind')).toHaveValue('terminal:codex')
      await dialog.locator('textarea').fill(prompt)
      expect(await kept()).toEqual([])
      await dialog.locator('button.start').click()
      await confirmParallel()
      await expect(find('.shell-pane')).toBeVisible()

      const pid = await waitUntil(async () => /PTY-(\d+)-0/.exec(await output())?.[1])
      expect(await output()).toContain('ARGS-' + Buffer.from(JSON.stringify(['--', prompt])).toString('base64'))
      const [first] = await kept()
      expect(first).toMatchObject({ agent: 'codex', ended: false, shellId: expect.stringMatching(/^agent-/) })
      await enter()
      await waitUntil(async () => (await output()).includes(`PTY-${pid}-1`))

      await page().reload()
      await expect(find(environmentReady)).toBeVisible()
      await expect(findAll('.raster > article.shell')).toHaveCount(1)
      await find('.raster > article.shell .open-session').click()
      await expect(find('.shell-pane')).toBeVisible()
      expect(await kept()).toMatchObject([{ shellId: first.shellId, agent: 'codex', ended: false }])
      await waitUntil(async () => (await output()).includes(`PTY-${pid}-1`))
      await enter()
      await waitUntil(async () => (await output()).includes(`PTY-${pid}-2`))

      await find('.shell-pane .pane-more').click()
      await find('button[role="menuitem"]*=Terminal schließen').click()
      await find('button=Terminal schließen', find('dialog.ask-dialog')).click()
      await expect(findAll('.shell-pane')).toHaveCount(0)
      await expect(findAll('.raster > article.shell')).toHaveCount(0)
      await waitUntil(async () => (await kept()).length === 0)
    } finally {
      expect(await direct(false)).toBe(false)
    }
  })
})
