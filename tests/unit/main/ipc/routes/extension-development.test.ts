/**
 * Die Routen des Entwicklermodus (erweiterungen/13, Q36): Stand mit der Angabe, ob der Ordner des Fensters im
 * Entwicklungsordner liegt; Schalter; Wahl des Ordners nur über den Ordnerdialog des Systems, nie als Pfad.
 */
import { describe, expect, it, vi } from 'vitest'
import { absolutePath } from '@src/shared/brands'
import { extensionDevelopment } from '@src/shared/contract/extension-development'
import type { WindowConnection as Page } from '@src/main/ports/connection'
import { createExtensionDevelopment } from '@src/main/ipc/plugins/extension-development'
import { routeExtensionDevelopment } from '@src/main/ipc/routes/extension-development'
import { routeHarness } from '@tests/support/route-harness'
import { fakePage } from '@tests/fakes/connection'
import { memoryAppData } from '@tests/fakes/app-data'

const project = absolutePath('/home/ada/code/kosten')
const inProject = fakePage(1)
const elsewhere = fakePage(2)
const onStartPage = fakePage(3)

function harness(chosen: string | null) {
  const development = createExtensionDevelopment({
    data: memoryAppData().appData,
    home: '/home/ada',
    platform: 'posix'
  })
  const registry = {
    environmentOf: (page: Page) =>
      page === inProject
        ? { path: project, name: 'kosten' }
        : page === elsewhere
          ? { path: absolutePath('/home/ada/code/fremd'), name: 'fremd' }
          : null
  }
  const dialog = { chooseFolder: vi.fn(async () => chosen) }
  const routes = routeHarness<Page>((router) => routeExtensionDevelopment(router, { development }, registry, dialog))
  return { routes, dialog, development }
}

describe('Entwicklermodus über den Vertrag', () => {
  it('ohne Wahl aus, ohne Ordner, nirgends „hier“', async () => {
    const { routes } = harness(null)
    expect(await routes.call(extensionDevelopment.state, undefined, inProject)).toEqual({ on: false, here: false })
  })

  it('der Ordner kommt aus dem Dialog des Fensters; „hier“ nur im Fenster eines Ordners darin, solange er an ist', async () => {
    const { routes, dialog } = harness(project)
    expect(await routes.call(extensionDevelopment.chooseFolder, undefined, inProject)).toEqual({ folder: project })
    expect(dialog.chooseFolder).toHaveBeenCalledWith(inProject)
    expect(await routes.call(extensionDevelopment.state, undefined, inProject)).toEqual({
      on: false,
      folder: project,
      here: false
    })
    expect(await routes.call(extensionDevelopment.setOn, { on: true }, inProject)).toEqual({ saved: true })
    expect(await routes.call(extensionDevelopment.state, undefined, inProject)).toMatchObject({ on: true, here: true })
    expect(await routes.call(extensionDevelopment.state, undefined, elsewhere)).toMatchObject({ here: false })
    expect(await routes.call(extensionDevelopment.state, undefined, onStartPage)).toMatchObject({ here: false })
  })

  it('abgebrochen oder zu weit: ein Grund, der alte Ordner bleibt', async () => {
    expect(await harness(null).routes.call(extensionDevelopment.chooseFolder, undefined, inProject)).toEqual({
      reason: 'cancelled'
    })
    const { routes } = harness('/home/ada')
    expect(await routes.call(extensionDevelopment.chooseFolder, undefined, inProject)).toEqual({ reason: 'too-broad' })
    expect(await routes.call(extensionDevelopment.state, undefined, inProject)).toEqual({ on: false, here: false })
  })
})
