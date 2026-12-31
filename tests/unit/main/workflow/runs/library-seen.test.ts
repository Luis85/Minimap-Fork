/**
 * Läufe und Auslöser von Checks, wie Agent, Handy und Erweiterung sie sehen (checks/26), an der echten Regel für Minimaps
 * Datenordner. Unter Windows gilt ein Name mit Doppelpunkt als unklar; `checks:lint@…` ist aber gar keine Datei.
 */
import { expect, it } from 'vitest'
import { createDataFolder } from '@src/main/data-folder/rule'
import type { FolderEntry, Refused } from '@src/main/ports/environment-files'
import { viewsSeenBy } from '@src/main/workflow/runs/library-seen'
import { absolutePath } from '@src/shared/brands'
import type { MonitoredRun } from '@src/shared/contract/workflow-runs'
import { CREDENTIAL_FILES } from '@src/shared/credential-files'
import type { PathPlatform } from '@src/shared/path-containment'
import { contributedFile } from '@src/shared/workflows/contributed'
import type { TriggersView } from '@src/shared/workflows/runs-view'

const here = absolutePath('/projekt')
const library = '/projekt/.minimap/workflows'
const check = { id: 'checks:lint', version: 'a1' }
const own = { id: 'review', version: 'b2' }
const callers = [{ kind: 'external' }, { kind: 'device' }, { kind: 'plugin' }] as const
const systems = ['win32', 'darwin', 'posix'] as const

/** `links`: Pfade, die in den Datenordner führen. `listed`: was im Ordner der Workflows liegt. */
function world(platform: PathPlatform, listed: string[] | Refused, links: string[] = []) {
  const there = Array.isArray(listed) ? listed.map((name) => `${library}/${name}`) : []
  const dataFolder = createDataFolder({
    places: {
      async placeOf(path) {
        const link = links.find((one) => path === one || path.startsWith(`${one}/`))
        if (link) return { path: path.replace(link, '/daten/versteck'), ids: ['daten'], missing: 0 }
        if (path === '/daten') return { path, ids: ['daten'], missing: 0 }
        const exists = path === library || there.includes(path)
        return { path, ids: ['projekt'], missing: exists ? 0 : 1 }
      },
      linksIn: async () => [],
      isCheckout: async () => false,
      holds: async () => false,
      checkoutHolds: async () => false
    },
    ...{ platform, folder: '/daten', sandboxes: '/daten/sandboxes', personalFiles: [] },
    credentialFiles: () => CREDENTIAL_FILES
  })
  const entries = Array.isArray(listed) ? listed.map((name): FolderEntry => ({ name, kind: 'file' })) : listed
  const files = { dataFolder, list: async () => entries }
  const run = ({ id, version }: typeof check, file: string) =>
    ({
      run: { runId: id, definition: { id, version, nodes: [] }, approved: { file } },
      usage: []
    }) as unknown as MonitoredRun
  return {
    async seen(caller: (typeof callers)[number], version: typeof check, file = contributedFile(version)) {
      const views = viewsSeenBy(files, caller as never, here)
      const entry = { ...version, file } as TriggersView['entries'][number]
      const { runs } = await views.runs({ runs: [run(version, file)], background: [] })
      const triggers = await views.triggers({ actor: null, entries: [entry] })
      return [runs.length, triggers.entries.length]
    }
  }
}

const cases = systems.flatMap((system) => callers.map((caller) => [system, caller.kind, caller] as const))

it.each(cases)('%s, %s: Lauf und Automatik eines Checks sind zu sehen', async (system, _, caller) => {
  expect(await world(system, []).seen(caller, check)).toEqual([1, 1])
  expect(await world(system, ['review.bpmn']).seen(caller, check)).toEqual([1, 1])
  expect(await world(system, { reason: 'missing' }).seen(caller, check)).toEqual([1, 1])
})

it.each(cases)('%s, %s: Was im Datenordner liegt, bleibt zu, gleich wie es heißt', async (system, _, caller) => {
  const file = contributedFile(own)
  const link = `${library}/${file}`
  // Eine Datei mit dem Namen einer Fassung, auch in anderer Schreibung im Verzeichnis.
  expect(await world(system, [file], [link]).seen(caller, own)).toEqual([0, 0])
  expect(await world(system, [file.toUpperCase()], [link]).seen(caller, own)).toEqual([0, 0])
  // Der ganze Ordner führt in den Datenordner, auch wenn dort keine solche Datei steht.
  expect(await world(system, [], [library]).seen(caller, check)).toEqual([0, 0])
  // Das Verzeichnis sagt nichts: dann wie bisher.
  expect(await world(system, { reason: 'outside' }, [link]).seen(caller, own)).toEqual([0, 0])
  // Ein gewöhnlicher Workflow.
  expect(await world(system, [], [`${library}/geheim.bpmn`]).seen(caller, own, 'geheim.bpmn')).toEqual([0, 0])
})

it('Windows: Ein unklarer Name, der nicht genau zur Fassung passt, bleibt zu', async () => {
  const { seen } = world('win32', [])
  for (const file of ['checks:lint@zz.published.bpmn', 'review.bpmn:strom', 'review.bpmn.'])
    expect(await seen({ kind: 'external' }, check, file)).toEqual([0, 0])
})
