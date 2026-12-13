// Sagt, wo das Programm des gebauten Pakets liegt (technik/184), und prüft den Stand von node-pty darin.
// Rein bis auf das Lesen der Dateien, damit ein Test es ohne Paket prüft.
import { existsSync, readFileSync } from 'node:fs'
import { join, posix } from 'node:path'

/** Das Windows-Paket muss genau das für die Terminals gebaute Addon enthalten. */
export function jobObjectProblem(packaged, built) {
  if (!existsSync(packaged)) return `Im Paket fehlt das Addon für das Job-Objekt: ${packaged}`
  if (!existsSync(built)) return `Das Addon für den Vergleich fehlt: ${built}`
  if (!readFileSync(packaged).equals(readFileSync(built))) return `Das Addon im Paket weicht von ${built} ab`
  return undefined
}

/** Das ausführbare Programm in der entpackten macOS-App (`Minimap.app`); Pfad nach macOS-Regeln, auch wenn der Test anderswo läuft. */
export function macProgramPath(app, productName = 'Minimap') {
  return posix.join(app, 'Contents', 'MacOS', productName)
}

/**
 * Der Fehler, wenn node-pty im Paket (Ordner `nodePty`) nicht die Version aus
 * package.json hat (`wanted`); sonst `undefined`.
 */
export function nodePtyVersionProblem(nodePty, wanted) {
  const packagedFile = join(nodePty, 'package.json')
  const packaged = existsSync(packagedFile) ? JSON.parse(readFileSync(packagedFile, 'utf8')).version : undefined
  if (packaged === wanted) return undefined
  return `node-pty im Paket ist ${packaged ?? 'nicht vorhanden'}, package.json legt ${wanted} fest`
}

/**
 * Der Fehler, wenn ripgrep (suche/06) im Paket nicht außerhalb des asar-Archivs
 * liegt: `resources` ist der Ordner mit `app.asar`, `target` etwa `win32-x64`;
 * sonst `undefined`. Aus dem Archiv heraus startet kein Programm.
 */
export function ripgrepProblem(resources, target) {
  const program = ripgrepProgram(resources, target)
  return existsSync(program) ? undefined : `Im Paket fehlt ripgrep: ${program}`
}

/** Wo `@vscode/ripgrep` das Programm im Paket sucht (`rgPath`, umgebogen nach `app.asar.unpacked`). */
export function ripgrepProgram(resources, target) {
  const binary = target.startsWith('win32-') ? 'rg.exe' : 'rg'
  return join(resources, 'app.asar.unpacked', 'node_modules', '@vscode', `ripgrep-${target}`, 'bin', binary)
}

/** Außerhalb des Archivs müssen Programm und Hinweis zur mitgelieferten Laufzeit liegen. */
export function inboxPackageProblems(resources, program) {
  return [join(resources, 'bin', program), join(resources, 'licenses', 'Node-26.15.0.txt')]
    .filter((path) => !existsSync(path))
    .map((path) => 'Im Paket fehlt ' + path)
}
