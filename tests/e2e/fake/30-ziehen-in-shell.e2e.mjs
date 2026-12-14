// Was hier bleibt, gehört zu Job 06 „Nebeneinander arbeiten“ und zieht mit technik/211 um: Die Randzonen
// des Feldes einer Shell öffnen eine Datei daneben (terminal/61). Das Ziehen auf eine Shell (Job 05) steht
// seit technik/206 unter tests/e2e/jobs/05-agenten-kontext-geben/.
import { expect, find, findAll, inPage, pause, pointer, releaseInput, test, waitUntil } from '../support/harness.mjs'
import { sidebarTab } from '../support/shared.mjs'
import { nordlicht } from '../support/nordlicht.mjs'

/** Der Puffer des Terminals der Shell, in Kachel oder Feld; umbrochene Zeilen wieder als eine. */
const bufferText = () =>
  inPage(() => {
    const buffer = document.querySelector('.shell-terminal .host')?.minimapTerminal?.buffer.active
    if (!buffer) return ''
    let text = ''
    for (let row = 0; row < buffer.length; row += 1) {
      const line = buffer.getLine(row)
      text += `${line?.isWrapped ? '' : '\n'}${line?.translateToString(true) ?? ''}`
    }
    return text
  })

const fileRow = (name) => find(`[role="treeitem"][title="${name}"]`)

// Dass nichts geschieht, lässt sich nur abwarten.
const settle = () => pause(500)

/** Öffnet eine Shell über die Karte und wartet auf ihre Eingabezeile. */
async function newShell() {
  await sidebarTab('explorer').click()
  await find('.new-actions button.new-terminal').click()
  await expect(find('.shell-pane')).toBeVisible()
  await waitUntil(async () => (await bufferText()).includes('fake$'), { timeoutMsg: 'Die Shell meldet sich nicht.' })
}

nordlicht(({ openProject }) => {
  test('am Rand des Feldes öffnet eine Datei daneben, die Shell bekommt nichts (terminal/61)', async () => {
    await openProject()
    await newShell()
    const edge = await inPage(() => {
      const { right, top, height } = document.querySelector('.shell-pane').getBoundingClientRect()
      return { x: Math.round(right - 12), y: Math.round(top + height / 2) }
    })
    await pointer.moveTo(fileRow('README.md'))
    await pointer.down()
    await pointer.moveBy(12, 0)
    await pointer.move(edge.x, edge.y)
    await pause(300)
    await expect(find('[data-zone="right"]')).toBeAttached()
    await releaseInput()
    await expect(find('.file-preview')).toBeVisible()
    await expect(findAll('section.field')).toHaveCount(2)
    await settle()
    expect(await bufferText()).not.toContain('README')
  })
})
