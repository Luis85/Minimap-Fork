/**
 * Der Ordner, über den der Dienst beim Entwickeln mit der App spricht (remote-control/121, 122): `vorgemerkt` ist das
 * wartende Update, gelöscht heißt angenommen; `handy` liegt da, solange das Handy die App nach einem Start erreichen muss;
 * `zustand.json` schreibt der Dienst.
 */
import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import * as v from 'valibot'
import { remoteUpdate } from '../../shared/remote/update'
import type { UpdateRequest } from '../ports/app-update'

/**
 * `inherited`: die Umgebung, die Kindprozesse bekommen. Der Ordner gilt nur dieser App; eine zweite, die ein Agent aus ihr
 * startet, darf das Update nicht für sie annehmen.
 */
export function updateRequestIn(folder: string, inherited: NodeJS.ProcessEnv): UpdateRequest {
  delete inherited['MINIMAP_UPDATE_FOLDER']
  const waiting = join(folder, 'vorgemerkt')
  const phone = join(folder, 'handy')
  return {
    waiting: () => existsSync(waiting),
    accept: () => rmSync(waiting, { force: true }),
    phoneExpected: (expected) => (expected ? writeFileSync(phone, '') : rmSync(phone, { force: true })),
    news() {
      try {
        return v.parse(remoteUpdate, JSON.parse(readFileSync(join(folder, 'zustand.json'), 'utf8')))
      } catch {
        // Der Dienst hat noch nichts zu sagen, oder eine ältere Fassung kennt sein Format nicht.
        return {}
      }
    }
  }
}
