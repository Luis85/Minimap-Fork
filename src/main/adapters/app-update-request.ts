/** Das Update, das der Dienst beim Entwickeln mit einer Datei vormerkt (remote-control/121); gelöscht heißt angenommen. */
import { existsSync, rmSync } from 'node:fs'
import type { UpdateRequest } from '../ports/app-update'

/**
 * `inherited`: die Umgebung, die Kindprozesse bekommen. Die Vormerkung gilt nur dieser App; eine zweite, die ein Agent aus
 * ihr startet, darf das Update nicht für sie annehmen.
 */
export function updateRequestFile(path: string, inherited: NodeJS.ProcessEnv): UpdateRequest {
  delete inherited['MINIMAP_UPDATE_REQUEST']
  return {
    waiting: () => existsSync(path),
    accept: () => rmSync(path, { force: true })
  }
}
