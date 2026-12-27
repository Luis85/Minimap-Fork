/**
 * Alte Vorab-Erteilungen an Profil-Agenten entfallen (agents-actors-and-personas/77, E102). Die ID genügt: Ein Agent
 * verliert die Erteilung auch, wenn sein Ordner gerade fehlt. Sessions ohne Agent und externe Clients bleiben.
 */
import * as v from 'valibot'
import { holderFromKey } from '../../shared/agent-api/caller'
import { profileAgentId } from '../../shared/agent-api/caller-tokens'
import type { PreGrantedAccess } from '../../shared/agent-api/stored-access'
import { folderKey, type PathPlatform } from '../../shared/path-containment'
import { asObject } from '../../shared/util/as-object'
import type { SettingsSource } from '../ports/settings-store'
import type { CoreSettingsLayer } from './moves'
import type { Settings } from './settings'

const KEY = 'agentApiAccess'
const STEP = 6

function isProfile(key: string) {
  const holder = holderFromKey(key)
  return holder?.kind === 'agent' && v.is(profileAgentId, holder.agentId)
}

function hasProfiles(access: PreGrantedAccess) {
  return Object.values(access).some((holders) => Object.keys(holders).some(isProfile))
}

/** Die Ordner bleiben auch leer stehen, damit ein Worktree danach nichts zusätzlich erbt. */
function withoutProfiles(access: PreGrantedAccess): PreGrantedAccess {
  return Object.fromEntries(
    Object.entries(access).map(([folder, holders]) => {
      const kept = Object.entries(holders).filter(([key]) => !isProfile(key))
      return [folder, Object.fromEntries(kept)]
    })
  )
}

/** Die erste Sicherung kann von einem unterbrochenen Versuch stammen. Jeder zu entfernende Wert muss darin stehen. */
function containsProfiles(
  copy: ReadonlyMap<string, unknown> | undefined,
  access: PreGrantedAccess,
  paths: PathPlatform
) {
  if (!copy) return false
  const savedByFolder = new Map([...copy].map(([folder, one]) => [folderKey(folder, paths), one]))
  return Object.entries(access).every(([folder, holders]) => {
    const saved = asObject(savedByFolder.get(folderKey(folder, paths)))
    return Object.entries(holders).every(([key, level]) => !isProfile(key) || saved[key] === level)
  })
}

/** Nur das Tor schreibt (E346), mit seinem Journal. Der Umzug setzt danach lediglich die Marke (E325). */
export function retireAgentAccess(
  settings: Pick<Settings, 'get' | 'isSaved' | 'readAsStored'>,
  layer: Pick<CoreSettingsLayer, 'stateOf' | 'hasMoved' | 'backUpAccess' | 'move'>,
  source: Pick<SettingsSource, 'stored'>,
  paths: PathPlatform
) {
  return (write: (next: PreGrantedAccess, before: PreGrantedAccess) => void): void => {
    if (layer.stateOf(STEP, 'folders') !== 'open' || !settings.readAsStored(KEY)) return
    // Ein noch nicht gespeicherter Schritt 3 hält alte Werte im Speicher. Dann reicht die Kopie der neuen Datei nicht.
    if (!layer.hasMoved(3, 'folders')) {
      const old = source.stored()
      if ('reason' in old || old.values) return
    }
    const before = settings.get(KEY)
    if (!hasProfiles(before) || !containsProfiles(layer.backUpAccess(), before, paths)) return
    write(withoutProfiles(before), before)
    if (!settings.isSaved(KEY) || hasProfiles(settings.get(KEY))) return
    layer.move({ version: STEP, folders: new Map() }, () => undefined, { carry: false })
  }
}
