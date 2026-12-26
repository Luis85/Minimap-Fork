/**
 * Der Dienst hinter dem Port „Projekt-Kit“ (`ports/project-kit.ts`, geteilte-domaene/11, ADR 0055), je Umgebung. Die
 * Vorlage liegt in der App; geschrieben wird nur über `write` und `remove`, nie beim Öffnen, beim Start oder durch
 * „Projekt einrichten“, und nur gegen den Stand des gezeigten Diffs (`token`). Ein Verweis auf dem Weg und was sich nicht
 * als Text lesen lässt, gehört Minimap nicht. Minimap liest das Kit hier nur als Text und startet es nie
 * (`tests/lint/projekt-kit-nie-ausfuehren.test.ts`).
 */
import { childEntry, ROOT_ENTRY, type AbsolutePath } from '../../shared/brands'
import {
  kitStatus,
  needsReplace,
  type KitAction,
  type KitOnDisk,
  type KitStatus
} from '../../shared/project-kit/install'
import { createSerially, type Serially } from '../../shared/util/serially'
import { lineDiff } from '../../shared/util/line-diff'
import { agentView } from '../ports/data-folder'
import type { EnvironmentFiles, FileReason } from '../ports/environment-files'
import type { SharedService } from '../ports/environment-services'
import type { KitChange, ProjectKit } from '../ports/project-kit'

export interface ProjectKitParts {
  files: EnvironmentFiles
  /** Die Ordner der App, soweit sie die Vorlage nennen. */
  appFiles: { kitTemplate(): AbsolutePath }
  /** Ob das Projekt eine Einrichtung zulässt, wie bei „Projekt einrichten“ (Regeln des Ordners). */
  allowed: (environment: AbsolutePath) => boolean
}

const FOLDER = childEntry(ROOT_ENTRY, '.minimap')
/** Dieselbe Datei wie `KIT_FILE`. */
const FILE = childEntry(FOLDER, 'kit.mjs')
/** Größer liest Minimap weder Vorlage noch Datei; die Vorlage hat gut 600 KB. */
const MAX_BYTES = 4_000_000

/** Was unter dem Pfad liegt, dazu der Stand, gegen den der Port schreibt. */
type Found = KitOnDisk & { version?: string }

interface View {
  found: Found
  template: string
  status: KitStatus
}

const unavailable = { reason: 'unavailable' } as const
const foreign = { reason: 'kit-foreign' } as const
const missing = { reason: 'missing' } as const
const refusedHere = { reason: 'refused' } as const
const nothing: Found = { kind: 'missing' }

/** Ein Grund des Ports beim Ändern: Der Stand ist nicht mehr der gelesene, oder es ging nicht. */
const refusedBy = (reason: FileReason) =>
  reason === 'changed' || reason === 'exists' || reason === 'missing'
    ? ({ reason: 'revision-changed' } as const)
    : ({ reason: 'write-failed' } as const)

const textOf = (found: Found): string => (found.kind === 'file' ? found.text : '')

/** Was unter `.minimap/kit.mjs` liegt, ohne einem Verweis zu folgen. */
async function onDisk(files: EnvironmentFiles, environment: AbsolutePath): Promise<Found> {
  for (const [entry, expected] of [
    [FOLDER, 'folder'],
    [FILE, 'file']
  ] as const) {
    const kind = await files.kind(environment, entry, { follow: false })
    if (typeof kind === 'object') return kind.reason === 'missing' ? nothing : { kind: 'unreadable' }
    if (kind !== expected) return { kind: kind === 'link' ? 'link' : 'unreadable' }
  }
  const read = await files.readText(environment, FILE, { maxBytes: MAX_BYTES })
  if (!('reason' in read)) return { kind: 'file', text: read.text, version: read.version }
  return read.reason === 'missing' ? nothing : { kind: 'unreadable' }
}

/** Schreibt die Vorlage gegen den gelesenen Stand; ohne `version` als neue Datei. Gibt zurück, warum es nicht ging. */
async function writeKit(files: EnvironmentFiles, environment: AbsolutePath, { found, template }: View) {
  const update = (expect: { version: string } | 'absent') =>
    files.update(environment, FILE, () => template, { expect, maxBytes: MAX_BYTES })
  if (found.version !== undefined) {
    const written = await update({ version: found.version })
    return 'reason' in written ? refusedBy(written.reason) : undefined
  }
  const folder = await files.makeFolder(environment, FOLDER)
  if (typeof folder !== 'string') return refusedBy(folder.reason)
  const written = await update('absent')
  if (!('reason' in written)) return undefined
  // Scheitert das Schreiben, bleibt kein leerer Ordner zurück; nur leer und nie rekursiv.
  if (folder === 'created') await files.removeEmptyFolder(environment, FOLDER)
  return refusedBy(written.reason)
}

/** Darf die Aktion diese Datei überhaupt anfassen? */
const touches = (action: KitAction, { found, status }: View): boolean =>
  action === 'remove' ? status.removable : found.kind === 'missing' || found.kind === 'file'

/** Die Sicht eines Aufrufers; `inTurn` teilen sich alle. */
function kitOver(
  { files: own, appFiles, allowed }: ProjectKitParts,
  files: EnvironmentFiles,
  environment: AbsolutePath,
  inTurn: Serially
): ProjectKit {
  const { sha256OfText } = files.hash

  async function look(): Promise<View | undefined> {
    // Die Vorlage gehört der App, nicht der Umgebung: Sie liest immer der Port selbst. Mit `follow`, denn gepackt liegt sie
    // in `app.asar`: Dort nennt Electron bei jeder Frage eine andere Kennung, und unter Windows schlüge der Vergleich fehl.
    const template = await own.readTextAt(appFiles.kitTemplate(), MAX_BYTES, { follow: true })
    if (template === undefined) return undefined
    const found = await onDisk(files, environment)
    return { found, template, status: kitStatus(found, template, sha256OfText) }
  }

  /** Der Stand hinter einem Diff: die Aktion, die Datei und, was geschrieben würde. */
  const tokenOf = (action: KitAction, { found, template }: View): string =>
    sha256OfText(JSON.stringify([action, found.kind, textOf(found), action === 'write' ? template : '']))

  /** Warum die Aktion mit diesem Klick nicht geht; `undefined`: Sie darf. */
  function refusal(action: KitAction, view: View, { token, replace }: KitChange) {
    if (!allowed(environment)) return refusedHere
    if (tokenOf(action, view) !== token) return { reason: 'revision-changed' } as const
    if (!touches(action, view)) return foreign
    return needsReplace(view.status, action) && !replace ? ({ reason: 'kit-modified' } as const) : undefined
  }

  const status = async () => (await look())?.status ?? unavailable

  return {
    status,
    async preview(action) {
      if (!allowed(environment)) return refusedHere
      const view = await look()
      if (!view) return unavailable
      if (action === 'remove' && view.found.kind === 'missing') return missing
      if (!touches(action, view)) return foreign
      const diff = lineDiff(textOf(view.found), action === 'remove' ? '' : view.template)
      return { status: view.status, token: tokenOf(action, view), diff }
    },
    write: (change) =>
      inTurn(environment, async () => {
        const view = await look()
        if (!view) return unavailable
        const refused = refusal('write', view, change)
        if (refused) return refused
        // Schon aktuell, auch mit Windows-Zeilenenden: Es gibt nichts zu schreiben.
        if (view.status.state === 'current') return view.status
        return (await writeKit(files, environment, view)) ?? status()
      }),
    remove: (change) =>
      inTurn(environment, async () => {
        const view = await look()
        if (!view) return unavailable
        if (view.found.kind === 'missing') return missing
        const refused = refusal('remove', view, change)
        if (refused) return refused
        const expect = { version: view.found.version ?? '' }
        const removed = await files.remove(environment, FILE, { expect })
        return removed === 'removed' ? status() : refusedBy(removed.reason)
      })
  }
}

/** Ergibt den Dienst je Umgebung. Zwei Klicks aus zwei Fenstern laufen nacheinander; der zweite trifft einen anderen Stand. */
export const createProjectKits =
  (parts: ProjectKitParts) =>
  (environment: AbsolutePath): SharedService<ProjectKit> => {
    const inTurn = createSerially()
    return { for: (viewer) => kitOver(parts, agentView(parts.files, viewer), environment, inTurn) }
  }
