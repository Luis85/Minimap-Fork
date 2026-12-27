/** Das Register „Werkzeuge der Erweiterungen“ nach denselben Regeln wie die des Kerns (E136, app-rahmen/143). */
import { join } from 'node:path'
import { createAppData } from '@src/main/adapters/app-data'
import { jsonExtensions } from '@src/main/adapters/app-data/extension-profile'
import { createToolsGateway } from '@src/main/ipc/plugins/extension-development/tools-gateway'
import { createExtensionToolAnswers } from '@src/main/ipc/plugins/extension-tool-answers'
import { absolutePath, type AbsolutePath } from '@src/shared/brands'
import { fakeLocalToolHost } from '@tests/fakes/local-tool-host'
import { describeRegister } from '../../../app/grant-registers/rules.testutil'
import type { RegisterWorld } from '../../../app/grant-registers/worlds'

const appData = (profile: string) => createAppData((file) => join(profile, file))
const silent = { info: () => {}, error: () => {} }

const extensionTools = (project: AbsolutePath): RegisterWorld => {
  const target = { id: 'zaehler', place: 'folder' } as const
  function gateway(profile: string) {
    const host = fakeLocalToolHost()
    const answers = createExtensionToolAnswers({
      userFolder: absolutePath(join(profile, 'extensions')),
      extensions: {
        list: async () => [{ ...target, state: { kind: 'ready' } }],
        readyManifests: () => []
      },
      supervisor: { failures: () => new Map(), refresh: async () => {}, forget: () => {} },
      developmentFolder: () => absolutePath(join(project, '.minimap', 'extensions', target.id)),
      platform: 'posix'
    })
    const extensionProfile = jsonExtensions(appData(profile), silent)
    const tools = createToolsGateway({ host, extensionProfile, answers, quitting: () => false, token: () => 'neu' })
    return { host, tools }
  }
  return {
    async grant(profile) {
      if (!(await gateway(profile).tools.start(project, target))) throw new Error('kein Grant')
    },
    async takesEffect(profile) {
      const { host, tools } = gateway(profile)
      await tools.resume(project)
      if (host.configs.size === 0) return false
      return !('reason' in (await host.connect().send({ token: 'neu', op: 'status' })))
    }
  }
}

describeRegister('Werkzeuge der Erweiterungen', extensionTools)
