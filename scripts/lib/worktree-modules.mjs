// Bereitet die Abhängigkeiten eines neuen Worktrees vor (remote-control/156): Passt die Installation des Hauptordners,
// verknüpft der Worktree sie, sonst installiert npm wie sonst auch.
//
// `node_modules` selbst ist dabei nie eine Verknüpfung: `npm ci` leerte durch sie hindurch den Hauptordner, und ein neues
// Paket landete dort. Der Worktree bekommt einen eigenen Ordner, in dem jedes Paket einzeln verknüpft ist, auch die unter
// `@name/` und die Programme in `.bin`. Löscht oder ersetzt npm darin etwas, trifft es nur die Verknüpfung.
// Ein neuer Worktree hat noch keine Pakete: Dieses Skript kommt darum ohne eines aus.
import {
  existsSync,
  lstatSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  readlinkSync,
  symlinkSync,
  unlinkSync
} from 'node:fs'
import { join } from 'node:path'

/** Den Stand der Installation schreibt npm als Letztes hierhin. */
const INSTALLED = join('node_modules', '.package-lock.json')
/** Was erst ein Skript nach der Installation holt. */
const FETCHED = ['node_modules/electron/path.txt']

/** @typedef {{ version?: string, integrity?: string, optional?: boolean, devOptional?: boolean }} Locked */

/**
 * Die Pakete einer Lockdatei; ohne oder mit unlesbarer Datei nichts.
 * @param {string} path @returns {Record<string, Locked> | undefined}
 */
function packagesOf(path) {
  try {
    const { packages } = JSON.parse(readFileSync(path, 'utf8'))
    return packages && typeof packages === 'object' ? packages : undefined
  } catch {
    return undefined
  }
}

/** @param {string} path @returns {'none' | 'link' | 'folder' | 'file'} */
function kindOf(path) {
  const found = lstatSync(path, { throwIfNoEntry: false })
  if (!found) return 'none'
  if (found.isSymbolicLink()) return 'link'
  return found.isDirectory() ? 'folder' : 'file'
}

/** @param {string | undefined} name */
const notInstalled = (name) => name && `im Hauptordner ist ${name} nicht so installiert`

/**
 * Welches Paket in `main` anders installiert ist, als die Lockdatei von `tree` verlangt; `undefined`, wenn alle passen. Es
 * zählt, was dort installiert ist, nicht die Lockdatei daneben: Nach einem Wechsel des Branches kann sie anders sein.
 * @param {string} main @param {string} tree
 */
export function whyPackagesDiffer(main, tree) {
  const wanted = packagesOf(join(tree, 'package-lock.json'))
  const installed = packagesOf(join(main, INSTALLED))
  if (!wanted) return 'package-lock.json ist nicht lesbar'
  if (!installed) return 'im Hauptordner ist nichts installiert'
  const names = Object.keys(wanted).filter(Boolean)
  const missing = names.find((name) => {
    const [want, have] = [wanted[name], installed[name]]
    // Ein Paket für ein anderes System fehlt mit Recht.
    if (!have) return !want?.optional && !want?.devOptional
    return have.version !== want?.version || have.integrity !== want?.integrity || !existsSync(join(main, name))
  })
  const extra = Object.keys(installed).find((name) => !wanted[name])
  return notInstalled(missing ?? extra)
}

/**
 * Warum die Installation in `main` nicht für `tree` taugt; `undefined`, wenn sie passt. Anders als `whyPackagesDiffer` zählt
 * auch, was erst ein Skript nach der Installation holt.
 * @param {string} main @param {string} tree
 */
export function whyNotShared(main, tree) {
  const differ = whyPackagesDiffer(main, tree)
  if (differ) return differ
  const wanted = packagesOf(join(tree, 'package-lock.json')) ?? {}
  return notInstalled(
    FETCHED.find((file) => wanted[file.slice(0, file.lastIndexOf('/'))] && !existsSync(join(main, file)))
  )
}

/**
 * Verknüpft jeden Eintrag von `from` in den neuen Ordner `to`; ein Ordner `@name` und `.bin` entstehen selbst.
 * @param {string} from @param {string} to
 */
function linkEach(from, to) {
  mkdirSync(to)
  for (const name of readdirSync(from)) {
    const [source, target] = [join(from, name), join(to, name)]
    if (name === '.bin' || (name.startsWith('@') && kindOf(source) === 'folder')) linkEach(source, target)
    // Zwischenspeicher und der Stand der Installation gehören dem Hauptordner.
    else if (name.startsWith('.')) continue
    // Ein Programm in `.bin` zeigt auf sein Paket daneben: So zeigt es im Worktree auf dessen Verknüpfung.
    else symlinkSync(kindOf(source) === 'link' ? readlinkSync(source) : source, target)
  }
}

/**
 * @param {{ main: string, tree: string, windows: boolean, install: (tree: string) => boolean, log: (line: string) => void }} parts
 * @returns {boolean} ob der Worktree bereit ist
 */
export function prepareModules({ main, tree, windows, install, log }) {
  if (main === tree) {
    log('Das ist der Hauptordner; dort installiert `npm install`.')
    return false
  }
  const modules = join(tree, 'node_modules')
  // Eine Verknüpfung des ganzen Ordners (`npm run worktree:add`) geht zuerst: `npm ci` leerte sonst ihr Ziel.
  if (kindOf(modules) === 'link') unlinkSync(modules)
  const reason = windows
    ? 'unter Windows'
    : kindOf(modules) !== 'none'
      ? 'node_modules gibt es schon'
      : whyNotShared(main, tree)
  if (reason) {
    log(`Eigene Installation: ${reason}.`)
    return install(tree)
  }
  linkEach(join(main, 'node_modules'), modules)
  log(`node_modules verknüpft mit ${main}`)
  return true
}
