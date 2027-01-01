/** Die bei der Übergabe an den Installer erwartete Version. Nur ein Hinweis beim nächsten Start (updates/05). */
import { randomUUID } from 'node:crypto'
import { lstatSync, renameSync, unlinkSync } from 'node:fs'
import { join } from 'node:path'
import { isReleaseVersion } from '../../../shared/releases/version'
import { compareVersions } from '../../../shared/util/semver'
import { readJsonFile, writeJsonFile } from '../app-data/json-file'

function discard(file: string): void {
  try {
    unlinkSync(file)
  } catch {
    // Ein fehlender oder gesperrter Hinweis darf den Start und das Beenden nicht verhindern.
  }
}

export function expectedUpdate(folder: string) {
  const marker = join(folder, 'expected-update.json')
  return {
    remember(version: string): void {
      if (!isReleaseVersion(version)) return
      try {
        writeJsonFile(marker, version)
      } catch {
        // Auch ohne beschreibbaren Ordner darf der Installer übernehmen.
      }
    },
    clear(): void {
      discard(marker)
    },
    missed(current: string): string | undefined {
      try {
        if (!lstatSync(marker, { throwIfNoEntry: false })?.isFile()) return undefined
        // Vor dem Lesen aus dem Weg nehmen. Nur ein Start erhält die Version, und ein neuer
        // Eintrag kann zwischen Lesen und Aufräumen nicht verloren gehen.
        const claimed = marker + '.' + randomUUID()
        renameSync(marker, claimed)
        try {
          const info = lstatSync(claimed)
          if (!info.isFile() || info.size > 1024 || !isReleaseVersion(current)) return undefined
          const expected = readJsonFile(claimed)
          return isReleaseVersion(expected) && compareVersions(expected, current) > 0 ? expected : undefined
        } finally {
          discard(claimed)
        }
      } catch {
        return undefined
      }
    }
  }
}
