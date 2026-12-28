/**
 * Adapter zum Port „Dateien der Umgebung“ (`ports/environment-files.ts`) mit
 * `node:fs`. Einträge der Umgebung in `entries.ts`, Auflösen in `resolve.ts`,
 * Lesen in `read.ts`, Schreiben in `write.ts`, `update` in `update.ts`; `environmentFiles` fasst alles
 * zusammen. Wem nicht jeder Ort offen steht, der bekommt dieselben Methoden durch eine andere Tür (`guarded`, `door.ts`).
 */
import type { AbsolutePath, EntryPath } from '../../../shared/brands'
import { bothClosed } from '../../ports/data-folder'
import type { EnvironmentFiles, UpdateChange, UpdateOptions } from '../../ports/environment-files'
import { childNames } from './child-names'
import { guardedDoor, openDoor, type Door } from './door'
import * as entries from './entries'
import { sha1OfBytes, sha256OfText } from '../node-hash'
import { folderSeenAt, referenceSeen, resolveSeen, textSeenAt } from './seen-places'
import { updateText } from './update'
import { locked, writing } from './write'

/**
 * Aufrufe von `update` auf denselben Eintrag laufen nacheinander. Der Schlüssel
 * ist Umgebung und Eintrag, wie genannt; schreibt jemand dieselbe Datei unter
 * einem anderen Namen (über einen Verweis), schützt die `version`. Eigene
 * Schlüssel neben denen von `writeText`, das darin unter seiner Sperre schreibt.
 */
const updateKey = (environment: string, entry: string): string => `\0update\0${environment}\0${entry}`

/** Der Port durch eine Tür (`door.ts`): Sie entscheidet, wer welches Ziel erreicht, gemessen ab der Umgebung des Aufrufs. */
export function filesThrough(door: Door): EnvironmentFiles {
  const files: EnvironmentFiles = {
    readText: (...args) => entries.readText(door.within(args[0]), ...args),
    readLines: (...args) => entries.readLines(door.within(args[0]), ...args),
    readBytes: (...args) => entries.readBytes(door.within(args[0]), ...args),
    writeText: (...args) => entries.writeText(door.within(args[0]), ...args),
    // Über das Objekt selbst: So gilt, was `readText` und `writeText` hier tun, auch für `update`.
    update(environment: AbsolutePath, entry: EntryPath, change: UpdateChange<string>, options?: UpdateOptions) {
      return locked(updateKey(environment, entry), () => updateText(files, environment, entry, change, options))
    },
    createExclusive: (...args) => entries.createExclusive(door.within(args[0]), ...args),
    makeFolder: (...args) => entries.makeFolder(door.within(args[0]), ...args),
    childNames: (...args) => childNames(door.within(args[0]), ...args),
    remove: (...args) => entries.remove(door.within(args[0]), ...args),
    removeEmptyFolder: (...args) => entries.removeEmptyFolder(door.within(args[0]), ...args),
    probeMove: (...args) => entries.probeMove(door.within(args[0]), ...args),
    list: (...args) => entries.list(door.within(args[0]), ...args),
    kind: (...args) => entries.kind(door.within(args[0]), ...args),
    stat: (...args) => entries.stat(door.within(args[0]), ...args),
    checkReference: (...args) => referenceSeen(door.within(args[0]), ...args),
    writing,
    resolve: (...args) => resolveSeen(door.within(args[0]), ...args),
    readTextAt: (...args) => textSeenAt(door, ...args),
    folderAt: (path) => folderSeenAt(door, path),
    hash: { sha1OfBytes, sha256OfText },
    // Wer schon eine Regel trägt, wird sie nicht los: Es gelten beide, und der Grund der ersten bleibt.
    guarded: (closed, projects) => filesThrough(guardedDoor(bothClosed(door.closed, closed, projects)))
  }
  return files
}

export const environmentFiles: EnvironmentFiles = filesThrough(openDoor)
