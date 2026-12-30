/** JSON-Dateien lesen und die eigenen der App schreiben. */
import { mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'

/**
 * `undefined`, wenn es die Datei nicht gibt oder sie kein JSON enthält.
 * Nicht lesbar heißt nicht leer: Dann schlägt der Aufruf fehl, sonst würde der
 * Inhalt überschrieben.
 */
export function readJsonFile(file: string): unknown {
  return readJsonFileChecked(file).value
}

/** Wie `readJsonFile`, meldet aber beschädigte Dateien. Mit `strictUtf8` zählen auch ungültige UTF-8-Bytes dazu. */
export function readJsonFileChecked(file: string, { strictUtf8 = false } = {}): { value: unknown; corrupt: boolean } {
  let content: string | Buffer
  try {
    content = readFileSync(file, { encoding: strictUtf8 ? null : 'utf8' })
  } catch (error) {
    // ENOTDIR: Ein Teil des Pfads ist eine Datei, also gibt es diese nicht. Windows
    // meldet das als ENOENT, macOS und Linux als ENOTDIR.
    const { code } = error as NodeJS.ErrnoException
    if (code === 'ENOENT' || code === 'ENOTDIR') return { value: undefined, corrupt: false }
    throw error
  }
  return parseJsonContent(content)
}

/** Prüft bei Rohdaten auch UTF-8. So lässt sich exakt der gelesene Stand vor einer Sicherung beurteilen. */
export function parseJsonContent(content: string | Buffer): { value: unknown; corrupt: boolean } {
  try {
    const text =
      typeof content === 'string' ? content : new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(content)
    return { value: JSON.parse(text.replace(LEADING_BOM, '')), corrupt: false }
  } catch {
    return { value: undefined, corrupt: true }
  }
}

/**
 * Manche Editoren unter Windows speichern mit BOM; `JSON.parse` lehnt es ab. Eigene
 * Regel statt `stripBom` (`shared/text-shape.ts`), weil diese Datei auch allein als Skript läuft.
 */
const LEADING_BOM = /^\uFEFF/

/** Zählt die Entwürfe dieses Prozesses. */
let drafts = 0

// Synchron, damit sich zwei Änderungen nicht überholen.
/**
 * `retryBusy`: Unter Windows (und nur dort) wartet das Ersetzen, solange ein
 * anderer Prozess die Datei hält; anderswo sind `EPERM` und `EACCES` echte Absagen.
 * Die Wahl trifft der Aufrufer (`adapters/app-data/index.ts`), weil diese Datei
 * auch ohne den Rest der App als Skript läuft.
 * `beforeReplace` läuft, wenn der Entwurf auf der Platte liegt; wirft es, bleibt das Original und der Entwurf geht weg.
 */
export function writeJsonFile(
  file: string,
  value: unknown,
  { retryBusy = false, beforeReplace }: { retryBusy?: boolean; beforeReplace?: () => void } = {}
): void {
  mkdirSync(dirname(file), { recursive: true })
  // Erst daneben schreiben: Ein Abbruch lässt die alte Datei heil. Der Name ist
  // je Prozess und Aufruf eindeutig, damit zwei Schreiber sich den Entwurf
  // nicht gegenseitig wegnehmen.
  const draft = `${file}.${process.pid}.${++drafts}.tmp`
  try {
    // `flush`: Der Entwurf liegt auf der Platte, bevor er das Original ersetzt; sonst kann die Datei
    // nach einem Stromausfall leer sein.
    writeFileSync(draft, JSON.stringify(value, null, 2), { flush: true })
    beforeReplace?.()
    replaceWith(draft, file, retryBusy)
  } catch (error) {
    rmSync(draft, { force: true })
    throw error
  }
}

/** Unter Windows schlägt `rename` fehl, solange ein anderer Prozess dieselbe Datei ersetzt; nur dort wird gewartet. */
const BUSY = new Set(['EPERM', 'EACCES', 'EBUSY'])
const RENAME_TRIES = 50
const RENAME_PAUSE_MS = 5
const pause = new Int32Array(new SharedArrayBuffer(4))

function replaceWith(draft: string, file: string, retryBusy: boolean): void {
  for (let attempt = 1; ; attempt += 1) {
    try {
      renameSync(draft, file)
      return
    } catch (error) {
      if (attempt >= RENAME_TRIES || !retryBusy || !BUSY.has((error as NodeJS.ErrnoException).code ?? '')) throw error
      // Synchron warten: Die Reihenfolge der Änderungen bleibt so erhalten.
      Atomics.wait(pause, 0, 0, RENAME_PAUSE_MS)
    }
  }
}
