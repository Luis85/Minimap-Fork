/**
 * Vertrag für die Designsysteme des Studios (design-systems/03, D2, D3, D13,
 * D20, D22): ihr Stand im Ordner des Fensters (S8) und „Als Standard setzen“.
 * Geschrieben wird nur im Hauptprozess, gegen den gelesenen Stand (S2);
 * Gründe aus geschlossenen Mengen, keine Texte.
 */
import * as v from 'valibot'
import type { Refused } from '../file-problem'
import { MAX_DESIGN_SYSTEM_NAME } from '../studio/design-system'
import { MAX_LINK_PATH } from '../studio/design-system-files'
import {
  DESIGN_SETTINGS_REASONS,
  DESIGN_SYSTEM_REASONS,
  type DesignSystemsSnapshot
} from '../studio/design-systems-model'
import { isStudioId } from '../studio/ids'
import { STUDIO_WRITE_REASONS, type StudioWriteReason } from '../studio/model'
import { event, none, nothing, request, schemaOf } from './define'
import { path, revision } from './values'

const designSystemId = v.pipe(
  v.string(),
  v.check((id) => isStudioId('ds', id))
)
const version = v.pipe(v.string(), v.maxLength(200))
const name = v.pipe(v.string(), v.maxLength(MAX_DESIGN_SYSTEM_NAME))
const projectPath = v.pipe(v.string(), v.maxLength(MAX_LINK_PATH))

const entry = v.object({
  id: designSystemId,
  folder: path,
  name: v.optional(name),
  linkedFile: v.optional(projectPath),
  invalid: v.optional(v.picklist(DESIGN_SYSTEM_REASONS)),
  worktree: v.optional(v.pipe(v.string(), v.maxLength(255))),
  hasPreview: v.boolean(),
  guidanceHash: v.optional(version)
})

const snapshot = schemaOf<DesignSystemsSnapshot>()(
  v.object({
    revision,
    default: v.nullable(designSystemId),
    settingsVersion: v.nullable(version),
    settingsProblem: v.optional(v.picklist(DESIGN_SETTINGS_REASONS)),
    systems: v.array(entry),
    unset: v.array(v.object({ path: projectPath, name: v.optional(name) })),
    tokensWaiting: v.array(
      v.pipe(
        v.string(),
        v.check((id) => isStudioId('pr', id))
      )
    )
  })
)

/** Nach „Als Standard setzen“: der neue Stand von `design-systems.json`, oder warum nicht. */
export type SetDefaultResult = { ok: true; version: string } | Refused<StudioWriteReason>
const setDefaultResult = schemaOf<SetDefaultResult>()(
  v.union([v.object({ ok: v.literal(true), version }), v.object({ reason: v.picklist(STUDIO_WRITE_REASONS) })])
)

export const studioDesignSystems = {
  /** Das Fenster zeigt die Designsysteme; der Stand kommt über `snapshot`. */
  show: request('studio-design-systems.show', { in: none, out: nothing, reads: true }),
  snapshot: event('studio-design-systems.snapshot', snapshot),
  /**
   * Setzt den Standard, nur gegen den gelesenen Stand der Datei
   * (`settingsVersion` des Stands; `null`: Es gab sie nicht). Ein fremder
   * Stand ergibt `changed` oder `exists` und bleibt.
   */
  setDefault: request('studio-design-systems.set-default', {
    in: v.object({ id: designSystemId, version: v.nullable(version) }),
    out: setDefaultResult
  })
}
