// Startet einen Befehl, dessen Module aus der App ohne Endung importieren: Node lädt sie so nicht, darum bündelt rolldown
// ihn wie `minimap` und `inbox` in einen Wegwerfordner.
import { mkdtempSync, realpathSync, rmSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'

/** Lädt das Bündeln erst beim Aufruf: Fehlen die Pakete, sagt ein Satz, was zu tun ist, statt eines Stapels. */
async function bundler() {
  try {
    return (await import('./node-sea.mjs')).bundleProgram
  } catch (error) {
    if (error instanceof Error && 'code' in error && error.code === 'ERR_MODULE_NOT_FOUND') return undefined
    throw error
  }
}

/** Bündelt die Datei `input` und lädt sie; `undefined`, wenn die Pakete des Projekts fehlen. */
export async function loadBundled(input) {
  const bundleProgram = await bundler()
  if (!bundleProgram) return undefined
  const folder = mkdtempSync(join(tmpdir(), 'minimap-befehl-'))
  try {
    const program = join(folder, 'befehl.cjs')
    await bundleProgram(input, program)
    return createRequire(import.meta.url)(program)
  } finally {
    rmSync(folder, { recursive: true, force: true })
  }
}

/**
 * Ruft die Funktion `name` der Datei `input` mit den Argumenten des Prozesses und dem Arbeitsordner auf und gibt ihr
 * Ergebnis aus. Dazu bekommt sie mit `source` den Ordner von `input`: Aus dem Bündel findet sie Dateien neben sich nicht.
 */
export async function runBundled(input, name) {
  const program = await loadBundled(input)
  if (!program) {
    console.error('Die Pakete des Projekts fehlen. Erst npm ci, dann noch einmal.')
    process.exitCode = 1
    return
  }
  const { out, err, exitCode } = await program[name](process.argv.slice(2), realpathSync(process.cwd()), {
    source: dirname(input)
  })
  if (out) console.log(out)
  if (err) console.error(err)
  process.exitCode = exitCode
}
