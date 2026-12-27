// Prüft einen Teil eines TypeScript-Projekts (testarchitektur/110): `node scripts/quality/typecheck-part.mjs <teil> <Argumente von tsc>`,
// die Teile stehen in scripts/lib/typecheck-parts.mjs. Wie `tsc --noEmit`, nur dass die Diagnosen allein für die Dateien des Teils
// entstehen; die Typen der übrigen entstehen nur, soweit der Teil sie braucht. Mit `--listFilesOnly` nennt er seine Dateien,
// mit `--extendedDiagnostics` Dateien, Typen und Speicher wie `tsc`. Exit 1 bei Typfehlern, 2 bei falschem Aufruf.
import { dirname } from 'node:path'
import ts from 'typescript'
import { globalTypeErrors } from '../lib/global-types.mjs'
import { PARTS, limitNotice, partFiles } from '../lib/typecheck-parts.mjs'

/** @param {readonly ts.Diagnostic[]} diagnostics */
function report(diagnostics) {
  const sorted = ts.sortAndDeduplicateDiagnostics(diagnostics)
  process.stdout.write(
    ts.formatDiagnostics(sorted, {
      getCurrentDirectory: ts.sys.getCurrentDirectory,
      getCanonicalFileName: (name) => name,
      getNewLine: () => '\n'
    })
  )
  return sorted.length
}

/**
 * Die Konfiguration des Projekts samt der Optionen aus dem Aufruf, oder nichts, wenn sie sich nicht lesen lässt (gemeldet).
 * @param {string} project
 * @param {ts.CompilerOptions} options
 */
const readConfig = (project, options) =>
  ts.getParsedCommandLineOfConfigFile(ts.sys.resolvePath(project), options, {
    ...ts.sys,
    onUnRecoverableConfigFileDiagnostic: (diagnostic) => report([diagnostic])
  })

/**
 * Das Programm des Teils; `mine` sind die Dateien, die er prüft, `strict` die ohne Recht auf globale Typen.
 * @param {string} id
 * @param {ts.ParsedCommandLine} config
 */
function load(id, config) {
  const { fileNames, options } = config
  const { roots, checks } = partFiles(id, fileNames, dirname(String(options.configFilePath)))
  const host = ts.createIncrementalCompilerHost(options)
  // Wie `tsc`: Doc-Kommentare nur lesen, wo ein Typfehler sie braucht. Das spart Speicher.
  host.jsDocParsingMode = ts.JSDocParsingMode.ParseForTypeErrors
  const builder = ts.createIncrementalProgram({
    rootNames: roots,
    options,
    configFileParsingDiagnostics: ts.getConfigFileParsingDiagnostics(config),
    host,
    createProgram: ts.createSemanticDiagnosticsBuilderProgram
  })
  const mine = builder.getSourceFiles().filter(({ fileName }) => checks(fileName))
  // Was jeder Teil lädt, darf globale Typen enthalten; Pakete prüft das Projekt nicht (`skipLibCheck`).
  const shared = new Set(roots.filter((file) => file.endsWith('.d.ts')))
  const strict = mine.filter(({ fileName }) => !shared.has(fileName) && !fileName.includes('/node_modules/'))
  return { builder, mine, strict }
}

/**
 * Die Diagnosen in der Reihenfolge von `tsc`: Typfehler erst, wenn Konfiguration, Syntax und globale Typen stimmen.
 * @param {ReturnType<typeof load>} loaded
 */
function diagnose({ builder, mine, strict }) {
  const early = [...builder.getConfigFileParsingDiagnostics(), ...builder.getSyntacticDiagnostics()]
  if (early.length > 0) return early
  const general = [...builder.getOptionsDiagnostics(), ...builder.getGlobalDiagnostics()]
  if (general.length > 0) return general
  // Erst alles, was sich seit dem Stand in .tsbuildinfo/ geändert hat, dann jede eigene Datei: Der zweite Blick nimmt das
  // Ergebnis des ersten oder des Stands und prüft nach, was dort fehlt.
  const own = new Set(mine)
  while (builder.getSemanticDiagnosticsOfNextAffectedFile(undefined, (file) => !own.has(file))) {
    // Die Ergebnisse merkt sich `builder`.
  }
  return [...strict.flatMap(globalTypeErrors), ...mine.flatMap((file) => [...builder.getSemanticDiagnostics(file)])]
}

/**
 * Speicher und Umfang nach der Prüfung: ausführlich auf Wunsch, sonst nur die Meldung über der Grenze.
 * @param {string} id
 * @param {ts.Program} program
 */
function reportUse(id, program) {
  const used = process.memoryUsage().heapUsed
  if (program.getCompilerOptions().extendedDiagnostics) {
    console.log(`Files: ${program.getSourceFiles().length}\nTypes: ${program.getTypeCount()}`)
    console.log(`Memory used: ${Math.round(used / 1024)}K\nTotal time: ${process.uptime().toFixed(2)}s`)
  }
  process.stdout.write(limitNotice(id, used, Boolean(process.env['GITHUB_ACTIONS'])))
}

/**
 * Teil und Projekt aus dem Aufruf; nichts, wenn er nicht stimmt.
 * @param {string[]} argv
 */
function parseCall([id = '', ...args]) {
  const { options, errors } = ts.parseCommandLine(args)
  const known = PARTS.some((part) => part.id === id)
  return known && options.project && errors.length === 0 ? { id, project: options.project, options } : undefined
}

/**
 * Prüft den Teil und schreibt seinen Stand; ergibt den Exit-Code.
 * @param {string} id
 * @param {ReturnType<typeof load>} loaded
 */
function check(id, loaded) {
  const found = diagnose(loaded)
  // Schreibt nur den Stand; scheitert das, steht der Grund in den Diagnosen.
  const errors = report([...found, ...loaded.builder.emit().diagnostics])
  reportUse(id, loaded.builder.getProgram())
  return errors > 0 ? 1 : 0
}

/**
 * Der Exit-Code des Laufs. Kein `process.exit`: Es schnitte eine lange Ausgabe in eine Pipe ab.
 * @param {string[]} argv
 */
function main(argv) {
  const call = parseCall(argv)
  if (!call) {
    const ids = PARTS.map((part) => part.id).join('|')
    console.error(`Aufruf: typecheck-part.mjs <${ids}> -p <tsconfig> [--incremental …]`)
    return 2
  }
  const config = readConfig(call.project, call.options)
  if (!config) return 1
  const loaded = load(call.id, config)
  if (!config.options.listFilesOnly) return check(call.id, loaded)
  process.stdout.write(loaded.mine.map(({ fileName }) => `${fileName}\n`).join(''))
  return 0
}

process.exitCode = main(process.argv.slice(2))
