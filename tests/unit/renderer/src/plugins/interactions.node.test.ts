import { describe, expect, it } from 'vitest'
import { pluginPages, rendererPlugins } from '@src/renderer/src/plugins'
import { interactionsRenderer } from '@src/renderer/src/plugins/interactions'

describe('Renderer-Teil der Interaktionsseiten', () => {
  it('steht in der Liste, die Seite „Entscheidungen“ lädt erst beim Öffnen', () => {
    expect(rendererPlugins.interactions).toBe(interactionsRenderer)
    const page = pluginPages.find(([kind]) => kind === 'decisions')?.[1]
    expect(page).toBe(interactionsRenderer.pages.decisions)
    expect(page && 'load' in page).toBe(true)
  })

  it('trägt ihren Store, den Knopf über dem Raster und „Nächste Entscheidung“ bei (Ticket 07)', () => {
    expect(interactionsRenderer.followers).toBeTypeOf('function')
    expect(interactionsRenderer.overviewButtons).toHaveLength(1)
    // „Nächste Entscheidung“ folgt ihrem Befehl als Teil von `followers` (`decisionEntryFollowers`).
    expect(interactionsRenderer).not.toHaveProperty('commands')
  })

  it('bietet Terminal-Sessions den Eintrag im Sessionkopf und das Öffnen ihrer Verweise (Ticket 34)', () => {
    expect(interactionsRenderer.terminalSession?.header).toBeTypeOf('object')
    expect(interactionsRenderer.terminalSession?.openLink).toBeTypeOf('function')
  })
})
