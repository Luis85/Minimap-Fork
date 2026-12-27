// Prüft einen Teil eines TypeScript-Projekts (testarchitektur/110): `node scripts/quality/typecheck-part.mjs <teil> <Argumente von tsc>`,
// die Teile stehen in scripts/lib/typecheck-parts.mjs. Wie `tsc --noEmit`, nur dass die Diagnosen allein für die Dateien des Teils
// entstehen; die Typen der übrigen entstehen nur, soweit der Teil sie braucht. Mit `--listFilesOnly` nennt er seine Dateien,
// mit `--extendedDiagnostics` Dateien, Typen und Speicher wie `tsc`. Exit 1 bei Typfehlern, 2 bei falschem Aufruf.
import { dirname } from 'node:path'
import ts from 'typescript'
import { harnessErrors } from '../lib/harness-ports.mjs'
import { globalTypeErrors, isFromPackage, packageTypeErrors } from '../lib/global-types.mjs'
import { PROJECTS, limitNotice, partFiles, projectOf } from '../lib/typecheck-parts.mjs'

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
 * @param {VueSupport} [vue]
 */
const readConfig = (project, options, vue) =>
  ts.getParsedCommandLineOfConfigFile(
    ts.sys.resolvePath(project),
    options,
    { ...ts.sys, onUnRecoverableConfigFileDiagnostic: (diagnostic) => report([diagnostic]) },
    undefined,
    undefined,
    vue?.fileExtensions
  )

/** @typedef {ReturnType<typeof import('../lib/vue-program.mjs').vueSupport>} VueSupport */

/** Ohne `.vue`: nichts zusätzlich laden, Optionen und Programm wie `tsc`. */
const PLAIN = {
  /** @type {string[]} */
  globalTypes: [],
  /** @param {ts.CompilerOptions} options */
  withVue: (options) => options,
  createBuilder: ts.createSemanticDiagnosticsBuilderProgram
}

/**
 * Das Programm des Teils; `mine` sind die Dateien, die er prüft, `strict` die ohne Recht auf globale Typen. `everywhere` sind die
 * Dateien, die jeder Teil lädt; nur mit `.vue`, denn nur dort gilt die Regel für Pakete.
 * @param {{ id: string, parts: import('../lib/typecheck-parts.d.mts').Part[] }} part
 * @param {ts.ParsedCommandLine} config
 * @param {VueSupport} [vue]
 */
function load({ id, parts }, config, vue) {
  const { fileNames, options } = config
  const { globalTypes, withVue, createBuilder } = vue ?? PLAIN
  const { roots, checks } = partFiles(parts, id, fileNames, dirname(String(options.configFilePath)))
  const host = ts.createIncrementalCompilerHost(options)
  // Wie `tsc`: Doc-Kommentare nur lesen, wo ein Typfehler sie braucht. Das spart Speicher.
  host.jsDocParsingMode = ts.JSDocParsingMode.ParseForTypeErrors
  const declarations = [...roots.filter((file) => file.endsWith('.d.ts')), ...globalTypes]
  const builder = ts.createIncrementalProgram({
    rootNames: [...roots, ...globalTypes],
    options: withVue(options),
    configFileParsingDiagnostics: ts.getConfigFileParsingDiagnostics(config),
    host,
    createProgram: createBuilder
  })
  const mine = builder.getSourceFiles().filter(({ fileName }) => checks(fileName))
  // Was jeder Teil lädt, darf globale Typen enthalten; Pakete prüft das Projekt nicht (`skipLibCheck`).
  const shared = new Set(declarations)
  const strict = mine.filter(({ fileName }) => !shared.has(fileName) && !isFromPackage(fileName))
  const loadedByAll = () => ts.createProgram({ rootNames: declarations, options, host }).getSourceFiles()
  const everywhere = vue && new Set(loadedByAll().map(({ fileName }) => fileName))
  return { builder, mine, strict, everywhere }
}

/**
 * Die Typfehler der eigenen Dateien und die Verstöße gegen die Regeln für globale Typen.
 * @param {ReturnType<typeof load>} loaded
 */
function typeErrors({ builder, mine, strict, everywhere }) {
  // Erst alles, was sich seit dem Stand in .tsbuildinfo/ geändert hat, dann jede eigene Datei: Der zweite Blick nimmt das
  // Ergebnis des ersten oder des Stands und prüft nach, was dort fehlt.
  const own = new Set(mine)
  while (builder.getSemanticDiagnosticsOfNextAffectedFile(undefined, (file) => !own.has(file))) {
    // Die Ergebnisse merkt sich `builder`.
  }
  const packages = everywhere ? packageTypeErrors(builder.getSourceFiles(), everywhere) : []
  return [
    ...packages,
    ...strict.flatMap(globalTypeErrors),
    ...strict.flatMap((file) => harnessErrors(builder.getProgram().getTypeChecker(), file)),
    ...mine.flatMap((file) => [...builder.getSemanticDiagnostics(file)])
  ]
}

/**
 * Die Diagnosen in der Reihenfolge von `tsc`: Typfehler erst, wenn Konfiguration, Syntax und globale Typen stimmen.
 * @param {ReturnType<typeof load>} loaded
 */
function diagnose(loaded) {
  const { builder } = loaded
  const early = [...builder.getConfigFileParsingDiagnostics(), ...builder.getSyntacticDiagnostics()]
  if (early.length > 0) return early
  const general = [...builder.getOptionsDiagnostics(), ...builder.getGlobalDiagnostics()]
  return general.length > 0 ? general : typeErrors(loaded)
}

/**
 * Speicher und Umfang nach der Prüfung: ausführlich auf Wunsch, sonst nur die Meldung über der Grenze.
 * @param {{ id: string, limitGb: number }} part
 * @param {ts.Program} program
 */
function reportUse({ id, limitGb }, program) {
  const used = process.memoryUsage().heapUsed
  if (program.getCompilerOptions().extendedDiagnostics) {
    console.log(`Files: ${program.getSourceFiles().length}\nTypes: ${program.getTypeCount()}`)
    console.log(`Memory used: ${Math.round(used / 1024)}K\nTotal time: ${process.uptime().toFixed(2)}s`)
  }
  process.stdout.write(limitNotice(id, used, limitGb, Boolean(process.env['GITHUB_ACTIONS'])))
}

/**
 * Teil und Projekt aus dem Aufruf; nichts, wenn er nicht stimmt.
 * @param {string[]} argv
 */
function parseCall([id = '', ...args]) {
  const { options, errors } = ts.parseCommandLine(args)
  const project = projectOf(id)
  return project && options.project && errors.length === 0
    ? { ...project, id, path: options.project, options }
    : undefined
}

/**
 * Prüft den Teil und schreibt seinen Stand; ergibt den Exit-Code.
 * @param {{ id: string, limitGb: number }} part
 * @param {ReturnType<typeof load>} loaded
 */
function check(part, loaded) {
  const found = diagnose(loaded)
  // Schreibt nur den Stand; scheitert das, steht der Grund in den Diagnosen.
  const errors = report([...found, ...loaded.builder.emit().diagnostics])
  reportUse(part, loaded.builder.getProgram())
  return errors > 0 ? 1 : 0
}

/**
 * Die Übersetzer von Vue; nur die Teile der Oberfläche laden sie.
 * @param {{ vue?: boolean | undefined, path: string }} call
 */
const vueFor = async ({ vue, path }) =>
  vue ? (await import('../lib/vue-program.mjs')).vueSupport(ts.sys.resolvePath(path)) : undefined

/**
 * Der Exit-Code des Laufs. Kein `process.exit`: Es schnitte eine lange Ausgabe in eine Pipe ab.
 * @param {string[]} argv
 */
async function main(argv) {
  const call = parseCall(argv)
  if (!call) {
    const ids = Object.values(PROJECTS).flatMap(({ parts }) => parts.map((part) => part.id))
    console.error(`Aufruf: typecheck-part.mjs <${ids.join('|')}> -p <tsconfig> [--incremental …]`)
    return 2
  }
  const vue = await vueFor(call)
  const config = readConfig(call.path, call.options, vue)
  if (!config) return 1
  const loaded = load(call, config, vue)
  if (!config.options.listFilesOnly) return check(call, loaded)
  process.stdout.write(loaded.mine.map(({ fileName }) => `${fileName}\n`).join(''))
  return 0
}

process.exitCode = await main(process.argv.slice(2))
