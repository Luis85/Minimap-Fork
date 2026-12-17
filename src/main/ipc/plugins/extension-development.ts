/**
 * Der Entwicklermodus der Nutzer-Erweiterungen (erweiterungen/13, Q25, Q36): ein Schalter und ein Entwicklungsordner,
 * gespeichert in `userData/extension-development.json`.
 *
 * Der Ordner ist eng gefasst, weil er zwei Dinge freischaltet: Erweiterungen darin laden ohne Vertrauensfrage (der Hash
 * ändert sich nach jedem Bau, `user-extensions.ts`), und die Werkzeuge „extensions“ dürfen für sie `reload` und
 * `status` (erweiterungen/17). Darum:
 *
 * - Er gilt nur, solange der Modus an ist (`folder`, `covers`).
 * - Er kommt nur aus der Wahl des Nutzers im Ordnerdialog (Route `user-extensions.choose-development-folder`, nur
 *   für Fenster); kein Pfad kommt über den Vertrag, und Werkzeuge oder der Erweiterungs-Host erreichen ihn nicht.
 * - Wurzel, Benutzerordner und jeder Ordner, der den Benutzerordner enthält, sind zu weit (`too-broad`).
 *
 * Was nicht lesbar ist, gilt als aus; Scheitern beim Speichern ist ein Grund, kein Wurf.
 */
import * as v from 'valibot'
import type { AbsolutePath } from '../../../shared/brands'
import { environment as folderSchema } from '../../../shared/contract/events/define'
import type { Refused } from '../../../shared/file-problem'
import { containsPath, type PathPlatform } from '../../../shared/path-containment'
import { pathRulesFor } from '../../git'
import { APP_FILES, type AppData } from '../../ports/app-data'
import type { SaveResult } from './extension-trust'

/** Der Stand: Modus an oder aus, der gewählte Ordner auch, wenn der Modus aus ist. */
interface DevelopmentState {
  readonly on: boolean
  readonly folder?: AbsolutePath
}

/** Der gewählte Ordner, oder warum nicht: zu weit oder nicht gespeichert. */
type ChooseFolderResult = { folder: AbsolutePath } | Refused<'too-broad' | 'failed'>

export interface ExtensionDevelopment {
  state(): DevelopmentState
  /** Der Entwicklungsordner, nur solange der Modus an ist. */
  folder(): AbsolutePath | undefined
  /**
   * Ob der Ordner einer Erweiterung im Entwicklungsordner liegt, solange der Modus an ist. Die Teile setzt es mit den
   * Regeln von `platform` zusammen, nicht mit denen des Rechners.
   */
  covers(folder: string, ...parts: string[]): boolean
  setOn(on: boolean): SaveResult
  /** Nimmt die Wahl aus dem Ordnerdialog als Entwicklungsordner. */
  choose(path: string): ChooseFolderResult
}

interface Options {
  data: Pick<AppData, 'read' | 'setKey'>
  /** Der Benutzerordner: Er und alles darüber ist zu weit. */
  home: string
  platform: PathPlatform
}

const stored = v.object({ on: v.optional(v.boolean(), false), folder: v.optional(folderSchema) })

export function createExtensionDevelopment({ data, home, platform }: Options): ExtensionDevelopment {
  const rules = pathRulesFor(platform)
  /** Zu weit: kein absoluter Pfad, die Wurzel eines Laufwerks oder ein Ordner, der den Benutzerordner enthält. */
  const tooBroad = (path: string): boolean =>
    !containsPath(path, path, platform) || rules.parse(path).root === path || containsPath(path, home, platform)

  function state(): DevelopmentState {
    let read: unknown
    try {
      read = data.read(APP_FILES.extensionDevelopment)
    } catch {
      // Nicht lesbar heißt aus.
      return { on: false }
    }
    const parsed = v.safeParse(stored, read)
    if (!parsed.success) return { on: false }
    const { on, folder } = parsed.output
    return folder !== undefined && !tooBroad(folder) ? { on, folder } : { on }
  }

  function save(next: DevelopmentState): SaveResult {
    try {
      data.setKey(APP_FILES.extensionDevelopment, 'on', next.on)
      data.setKey(APP_FILES.extensionDevelopment, 'folder', next.folder)
      return { saved: true }
    } catch {
      return { reason: 'failed' }
    }
  }

  const folder = (): AbsolutePath | undefined => {
    const now = state()
    return now.on ? now.folder : undefined
  }

  return {
    state,
    folder,
    covers(path, ...parts) {
      const root = folder()
      return root !== undefined && containsPath(root, rules.join(path, ...parts), platform)
    },
    setOn: (on) => save({ ...state(), on }),
    choose(path) {
      const read = v.safeParse(folderSchema, path)
      if (!read.success || tooBroad(read.output)) return { reason: 'too-broad' }
      const chosen = read.output
      const saved = save({ ...state(), folder: chosen })
      return 'saved' in saved ? { folder: chosen } : saved
    }
  }
}
