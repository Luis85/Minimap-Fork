/** Das Projekt-Kit in Tests (geteilte-domaene/11): kleine Kits mit gültigem Kopf und der echte Dienst über einer davon als Vorlage. */
import { sha256OfText } from '../../src/main/adapters/node-hash'
import type { EnvironmentFiles } from '../../src/main/ports/environment-files'
import { createProjectKits, type ProjectKitParts } from '../../src/main/setup'
import { absolutePath } from '../../src/shared/brands'
import { kitHeadLine } from '../../src/shared/project-kit/head'

/** Ein Kit dieser Fassung mit passender Prüfsumme. */
export const sampleKit = (version = 2, body = 'console.log("kit")\n'): string =>
  `${kitHeadLine(version, sha256OfText(body))}\n${body}`

/** Die Teile des Dienstes; die Vorlage kommt aus `template` statt aus dem Ordner der App. */
export const kitParts = (
  files: EnvironmentFiles,
  { template = sampleKit(), allowed = () => true }: { template?: string | undefined; allowed?: () => boolean } = {}
): ProjectKitParts => ({
  files: { ...files, readTextAt: async () => template },
  appFiles: { kitTemplate: () => absolutePath('/app/kit.mjs.txt') },
  allowed
})

/** Der Dienst `projectKit` für einen Auflöser. */
export const kitService = (files: EnvironmentFiles) => ({ create: createProjectKits(kitParts(files)) })
