/**
 * Der Hauptprozess der Einrichtung im Projekt im Clickdummy (seit mcp-server/08): beantwortet `mcp-project.status` und
 * `mcp-project.apply` über den falschen Transport, wie der echte Kern. So zeigt der Clickdummy den echten Abschnitt
 * *Im Projekt* (`McpProject.vue`, `McpProjectDiff.vue`) mit dem echten Store. Ein Zustand des Panels setzt die Datei
 * über `apply`; „Einrichten“, „Ersetzen“ und „Entfernen“ im Diff laufen danach durch die echte Anfrage (im Protokoll).
 */
import { contract } from '@src/shared/contract'
import type { SampleTransport } from '@clickdummy/workbench'
import { allAs, projectStatus, type ProjectFile } from './daten'

/** Der Clickdummy des Kerns; ohne Datei ist kein Ordner offen. */
function fakeProject(sample: SampleTransport) {
  let file: ProjectFile | undefined

  sample.answer(contract.mcpProject.status, () =>
    file ? { files: [projectStatus(file)] } : { reason: 'folder-not-open' as const }
  )
  sample.answer(contract.mcpProject.apply, ({ action }) => {
    if (!file) return { reason: 'folder-not-open' as const }
    file = { exists: true, entries: allAs(action === 'set-up' ? 'configured' : 'missing') }
    return { ok: true as const }
  })

  return {
    /** Setzt die Datei des Zustands; danach liest der Rahmen den Abschnitt neu (`Einstellungen.vue`). */
    apply(next: ProjectFile | undefined): void {
      file = next
    }
  }
}

type FakeProject = ReturnType<typeof fakeProject>
let installed: FakeProject | undefined

/** Aus `data` in main.ts. */
export function installProject(sample: SampleTransport): void {
  installed = fakeProject(sample)
}

/** Der eingerichtete Kern, für den Rahmen (`Einstellungen.vue`). */
export function clickdummyProject(): FakeProject {
  if (!installed) throw new Error('installProject(sample) fehlt in main.ts.')
  return installed
}
