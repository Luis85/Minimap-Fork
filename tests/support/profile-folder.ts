/** Ein Profil im temporären Ordner für Tests, die nach einem Wert in allen seinen Dateien suchen (app-rahmen/123). */
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { onTestFinished } from 'vitest'

export function profileFolder(contents: Readonly<Record<string, string>> = {}) {
  const folder = mkdtempSync(join(tmpdir(), 'minimap-profil-'))
  onTestFinished(() => rmSync(folder, { recursive: true, force: true }))
  const file = (...names: string[]) => join(folder, ...names)
  for (const [name, text] of Object.entries(contents)) writeFileSync(file(name), text)
  const names = () => readdirSync(folder, { recursive: true, withFileTypes: true }).filter((entry) => entry.isFile())
  return {
    folder,
    file,
    text: (name: string) => readFileSync(file(name), 'utf8'),
    /** Der Inhalt aller Dateien, auch in Unterordnern. */
    allText: () => names().map((entry) => readFileSync(join(entry.parentPath, entry.name), 'latin1')).join('\n') // prettier-ignore
  }
}
