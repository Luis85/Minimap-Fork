// `.vue`-Dateien in einem TypeScript-Programm (testarchitektur/111): dieselbe Sprachanbindung wie `vue-tsc`, nur ohne dessen `tsc`,
// damit ein Teil der Typprüfung allein seine Dateien prüfen kann. `@vue/language-core` übersetzt eine Komponente in TypeScript,
// `proxyCreateProgram` aus `@volar/typescript` reicht das dem Programm und rechnet die Fehler auf die `.vue` zurück.
//
// Beide Pakete kommen über `vue-tsc`, damit sie zu seiner Version passen; eigene Einträge in package.json liefen auseinander.
// `allowNonTsExtensions` setzt auch der Sprachdienst von TypeScript. Ohne sie lehnt das Programm jede `.vue` ab, die es nennt
// (TS6054): Fällt sie weg, wird der Lauf rot und lässt nichts aus.
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import ts from 'typescript'

const require = createRequire(import.meta.url)
const { getLanguagePluginsVersion } = require('vue-tsc')
const fromVueTsc = createRequire(require.resolve('vue-tsc'))
const core = fromVueTsc('@vue/language-core')
const { proxyCreateProgram } = fromVueTsc('@volar/typescript')

/**
 * Liest `.vue` nur als Text: `@volar/typescript` nimmt von dieser Datei allein Text und Fassung und ersetzt sie durch die
 * Übersetzung. TypeScript läse das Markup sonst als Code und behielte den Baum (gemessen 0,2 GB je Teil).
 * @param {ts.CompilerHost} host
 */
function withoutVueSyntax(host) {
  /** @type {WeakSet<ts.SourceFile>} */
  const light = new WeakSet()
  /** @type {ts.CompilerHost['getSourceFile']} */
  const getSourceFile = (fileName, target, ...rest) => {
    const text = fileName.endsWith('.vue') ? host.readFile(fileName) : undefined
    if (text === undefined) return host.getSourceFile(fileName, target, ...rest)
    const file = Object.assign(ts.createSourceFile(fileName, '', target), { text, version: host.createHash?.(text) })
    light.add(file)
    return file
  }
  return { light, getSourceFile }
}

/**
 * Jede nur als Text gelesene `.vue` muss übersetzt im Programm stehen.
 * @param {ts.Program} program
 * @param {WeakSet<ts.SourceFile>} light
 */
function assertTranslated(program, light) {
  const untranslated = program.getSourceFiles().find((file) => light.has(file))
  if (untranslated) throw new Error(`Vue hat ${untranslated.fileName} nicht übersetzt, sie bliebe ungeprüft.`)
}

/**
 * Die Anbindung für das Projekt `project` (Pfad seiner tsconfig).
 * @param {string} project
 */
export function vueSupport(project) {
  const { vueOptions } = core.createParsedCommandLine(ts, ts.sys, project)
  /** @type {string[]} */
  const extensions = core.getAllExtensions(vueOptions)
  if (!extensions.includes('.vue'))
    throw new Error('Vue nennt die Endung .vue nicht, Komponenten ohne Import blieben ungeprüft.')
  const createProgram = proxyCreateProgram(
    ts,
    ts.createProgram,
    /** @type {(_ts: unknown, program: ts.CreateProgramOptions) => unknown} */
    (_ts, { options }) => ({
      languagePlugins: [core.createVueLanguagePlugin(ts, options, vueOptions, (/** @type {string} */ id) => id)]
    })
  )
  return {
    /** Damit `include` auch `.vue` findet. */
    fileExtensions: extensions.map((extension) => ({
      extension: extension.slice(1),
      isMixedContent: true,
      scriptKind: ts.ScriptKind.Deferred
    })),
    /** Auf diese globalen Typen verweist jede übersetzte Komponente; jeder Teil lädt sie, auch einer ohne Komponente. */
    globalTypes: ['template-helpers.d.ts', 'props-fallback.d.ts'].map((file) =>
      join(vueOptions.typesRoot, file).replaceAll('\\', '/')
    ),
    /**
     * Die Optionen für ein Programm mit `.vue`. Der Stand in .tsbuildinfo/ gehört zur Fassung der Anbindung: Eine andere übersetzt
     * anders, ihr alter Stand verschwiege neue Fehler.
     * @param {ts.CompilerOptions} options
     * @returns {ts.CompilerOptions}
     */
    withVue(options) {
      const version = getLanguagePluginsVersion(ts, options).replaceAll(/[^\w.-]/g, '-')
      const state = options.tsBuildInfoFile
      return {
        ...options,
        allowNonTsExtensions: true,
        ...(state && { tsBuildInfoFile: join(dirname(state), `${version}-${state.split(/[\\/]/).at(-1)}`) })
      }
    },
    /** @type {ts.CreateProgram<ts.SemanticDiagnosticsBuilderProgram>} */
    createBuilder(rootNames, options, host, oldProgram, configFileParsingDiagnostics) {
      if (!rootNames || !options || !host) throw new Error('Das Programm braucht Dateien, Optionen und Host.')
      const { light, getSourceFile } = withoutVueSyntax(host)
      const program = createProgram({
        rootNames,
        options,
        host: { ...host, getSourceFile },
        configFileParsingDiagnostics
      })
      assertTranslated(program, light)
      return ts.createSemanticDiagnosticsBuilderProgram(program, host, oldProgram, configFileParsingDiagnostics)
    }
  }
}
