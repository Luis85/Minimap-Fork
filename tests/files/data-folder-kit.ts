/**
 * Das Projekt-Kit in den Welten der Probe (agenten-zugriff/65, geteilte-domaene/11). Diff, Schreiben und Entfernen lässt
 * das Tor nur den Menschen; dass auch der Dienst die Regel einhält, fragt die Probe ihn darum selbst, als jede andere Art
 * von Aufrufer.
 */
import type { ProjectKit } from '../../src/main/ports/project-kit'
import { createProjectKits } from '../../src/main/setup'
import { kitParts, sampleKit } from '../fakes/project-kit'
import type { OperationRow } from './data-folder-operations'
import { SECRET_NAME, SECRET_TEXT } from './data-folder-world'

const onKit = (ask: (kit: ProjectKit) => Promise<unknown>): OperationRow => ({
  files: 'rule',
  probe: () => ({
    stored: { '.minimap/kit.mjs': sampleKit(1, `// ${SECRET_TEXT}\n`) },
    callers: ['minimap-agent', 'external'],
    // Über dem Datenordner reichte nur ein Verweis hinein, und den liest das Kit für niemanden.
    situations: ['inside'],
    call: ({ environment, files, caller }, kind) =>
      ask(createProjectKits(kitParts(files))(environment).for(caller(kind)))
  })
})

const changeKit = (action: 'write' | 'remove') =>
  onKit(async (kit) => {
    const shown = await kit.preview(action)
    return kit[action]({ token: 'token' in shown ? shown.token : '', replace: true })
  })

export const PROJECT_KIT_ROWS: Readonly<Record<string, OperationRow>> = {
  // Der Zustand nennt keinen Namen: Dass er die Datei sah, sagt allein „veraltet“.
  'project-kit.status': onKit(async (kit) => {
    const status = await kit.status()
    return 'state' in status && status.state === 'outdated' ? SECRET_NAME : status
  }),
  'project-kit.preview': onKit((kit) => kit.preview('write')),
  'project-kit.write': changeKit('write'),
  'project-kit.remove': changeKit('remove')
}
