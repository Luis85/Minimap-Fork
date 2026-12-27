/**
 * Was die Liste „Dateien mit Zugangsdaten“ trifft (agenten-zugriff/73, E331, E360). Rein; wer Inhalt herausgibt, fragt
 * über `src/main/data-folder/`, nie selbst.
 *
 * Verglichen wird ohne Groß und klein, in einer Schreibung der Umlaute (NFC) und ohne, was Windows am Ende eines Namens
 * nicht unterscheidet: Punkte, Leerzeichen und einen Datenstrom (`.env::$DATA`). Das gilt auf jedem System.
 *
 * Ein Muster mit Schrägstrich zählt ab dem Ordner des Projekts. Im Zweifel ist eine Datei zu:
 * - Es zählt auch ab jedem Ordner über dem Projekt. Ist `secrets/` selbst geöffnet oder etwas darin, öffnet das nichts.
 * - Darunter zählt es ab jedem Ordner, der selbst ein Projekt ist, etwa einem Worktree; auch, wenn das nicht feststeht.
 * - Ohne Angabe des Projekts zählt es überall im Pfad.
 */
import type { CredentialFiles } from './credential-files'

type Name = readonly string[]
type Pattern = readonly Name[]

/** Ein Name oder Muster, wie ihn ein Dateisystem vergleicht, das vieles nicht unterscheidet. */
function plainName(name: string): string {
  const stream = name.indexOf(':', 1)
  const own = (stream < 0 ? name : name.slice(0, stream)).replace(/^(.*[^. ])[. ]+$/s, '$1')
  // Erst groß, dann klein: So fallen auch Zeichen zusammen, die nur eine der zwei Formen teilen.
  return own.normalize('NFC').toUpperCase().toLowerCase().normalize('NFC')
}

const compiled = (name: string): Name => [...plainName(name)]

/**
 * Passt `name` ganz auf `pattern`? Ohne regulären Ausdruck: Nach einem Fehlschlag geht es nur zum letzten `*` zurück, die
 * Zeit wächst also höchstens mit dem Produkt der Längen.
 */
function fits(pattern: Name, name: Name): boolean {
  let [at, star, retry] = [0, -1, 0]
  let index = 0
  while (index < name.length) {
    if (pattern[at] === '*') {
      star = at++
      retry = index
    } else if (at < pattern.length && (pattern[at] === '?' || pattern[at] === name[index])) {
      at++
      index++
    } else if (star >= 0) {
      at = star + 1
      index = ++retry
    } else return false
  }
  while (pattern[at] === '*') at++
  return at === pattern.length
}

/** Der letzte Name eines Pfads. Ein `\` trennt unter Windows und gehört sonst zum Namen; darum zählen beide Lesarten. */
function lastNames(path: string): Name[] {
  const last = path.slice(path.lastIndexOf('/') + 1)
  const names = new Set([last, last.slice(last.lastIndexOf('\\') + 1)])
  return [...names].filter((name) => name !== '').map(compiled)
}

/** Ein Pfad in Gliedern; `folder(depth)` ist der Ordner aus den ersten `depth`, wie er dasteht. */
interface Parts {
  names: Name[]
  folder(depth: number): string
  /** Er enthält `..`: Wo er endet, hängt an Verweisen, darum misst ihn niemand ab einem Projekt. */
  climbs: boolean
}
function partsOf(path: string): Parts {
  const parts: { name: string; end: number }[] = []
  let climbs = false
  for (const { 0: name, index } of path.matchAll(/[^/\\]+/g)) {
    if (name === '..') {
      climbs = true
      parts.pop()
    } else if (name !== '.') parts.push({ name, end: index + name.length })
  }
  return {
    climbs,
    names: parts.map(({ name }) => compiled(name)),
    folder: (depth) => path.slice(0, parts[depth - 1]?.end ?? 0)
  }
}

const sameName = (a: Name, b: Name | undefined): boolean => b !== undefined && a.join('') === b.join('')

/** Wie viele Glieder die Projekte haben, in denen der Pfad liegt; leer, wenn er in keinem liegt. */
function basesOf({ names, climbs }: Parts, projects: readonly string[]): number[] {
  if (climbs) return []
  return projects.flatMap((project) => {
    const base = partsOf(project).names
    return base.every((name, index) => sameName(name, names[index])) ? [base.length] : []
  })
}

/** Ob ein Pfad auf ein Muster passt: ganz (`whole`), oder er ist ein Ordner darüber (`above`, mit dem Rest des Musters). */
function hitAt(pattern: Pattern, names: readonly Name[], start: number): 'whole' | Pattern | undefined {
  const own = names.slice(start, start + pattern.length)
  if (own.length === 0 || !own.every((name, index) => fits(pattern[index]!, name))) return undefined
  return own.length === pattern.length ? 'whole' : pattern.slice(own.length)
}

/** Woran ein Pfad gemessen wird. */
export interface MeasuredFrom {
  /** Die Ordner der Projekte, voll; ohne einen zählt jedes Glied des Pfads. */
  readonly projects?: readonly string[]
  /** Ist dieser Ordner auf dem Weg selbst ein Projekt? `undefined`: Es steht nicht fest. */
  readonly isOwnProject?: (folder: string) => boolean | undefined
}

/** Passt der Name eines Eintrags auf dieses Glied eines Musters? */
type NameCheck = (name: string) => boolean
const checksOf = (pattern: Pattern): NameCheck[] => pattern.map((one) => (name) => fits(one, compiled(name)))

export interface CredentialList {
  /** Nennt die Liste Pfade? Sonst zählt nur der Name, gleich wo das Projekt beginnt. */
  readonly hasPaths: boolean
  /** Enthält die Datei an diesem Pfad Zugangsdaten? Ein `/` am Ende meint einen Ordner; ihn trifft nur ein Pfadmuster. */
  isListed(path: string, from?: MeasuredFrom): boolean
  /** Die Ordner auf dem Weg, von denen die Antwort abhängt: Ist einer selbst ein Projekt (`isOwnProject`)? */
  asked(path: string, projects: readonly string[]): string[]
  /**
   * Was in dem Ordner `path` liegen müsste, damit ein Pfadmuster etwas darin trifft: je Muster die Prüfung der Namen, von
   * oben. Wer den Ordner als Ganzes verschiebt, nähme es aus der Liste.
   */
  below(path: string, from?: MeasuredFrom): NameCheck[][]
  /** Dasselbe für jeden Ordner, der selbst ein Projekt ist, etwa einen Worktree: Dort beginnt jedes Pfadmuster neu. */
  readonly inProject: readonly (readonly NameCheck[])[]
}

export function credentialList({ patterns, exceptions }: CredentialFiles): CredentialList {
  const isPath = (pattern: string) => /[/\\]/.test(pattern)
  const sorted = (list: readonly string[]) => ({
    names: list.filter((one) => !isPath(one)).map(compiled),
    paths: list.filter(isPath).map((one) => partsOf(one).names)
  })
  const [closed, open] = [sorted(patterns), sorted(exceptions)]

  /** Die Stellen im Pfad, ab denen eines der Muster ihn ganz trifft. */
  const starts = (list: readonly Pattern[], { names }: Parts): number[] =>
    names.flatMap((_name, start) => (list.some((one) => hitAt(one, names, start) === 'whole') ? [start] : []))

  /** Zählt ein Muster ab dieser Stelle, und steht fest, dass genau dort ein Projekt beginnt? */
  function measured(parts: Parts, { projects = [], isOwnProject }: MeasuredFrom) {
    const bases = basesOf(parts, projects)
    const own = (start: number) => (bases.length > 0 ? isOwnProject?.(parts.folder(start)) : undefined)
    return {
      counts: (start: number) => bases.length === 0 || bases.some((base) => start <= base) || own(start) !== false,
      isProject: (start: number) =>
        bases.includes(start) || (bases.every((base) => start > base) && own(start) === true)
    }
  }

  return {
    hasPaths: closed.paths.length + open.paths.length > 0,
    inProject: closed.paths.map(checksOf),
    isListed(path, from = {}) {
      const parts = partsOf(path)
      const { counts, isProject } = measured(parts, from)
      const opened = new Set(starts(open.paths, parts))
      if (starts(closed.paths, parts).some((start) => counts(start) && !opened.has(start))) return true
      const byName = lastNames(path).some(
        (name) => closed.names.some((one) => fits(one, name)) && !open.names.some((one) => fits(one, name))
      )
      return byName && ![...opened].some(isProject)
    },
    asked(path, projects) {
      const parts = partsOf(path)
      const bases = basesOf(parts, projects)
      if (bases.length === 0) return []
      const all = [...closed.paths, ...open.paths]
      return parts.names.flatMap((_name, start) =>
        bases.every((base) => start > base) && all.some((one) => hitAt(one, parts.names, start))
          ? [parts.folder(start)]
          : []
      )
    },
    below(path, from = {}) {
      const parts = partsOf(path)
      const { counts } = measured(parts, from)
      return closed.paths.flatMap((pattern) =>
        parts.names.flatMap((_name, start) => {
          const rest = counts(start) ? hitAt(pattern, parts.names, start) : undefined
          return Array.isArray(rest) ? [checksOf(rest)] : []
        })
      )
    }
  }
}
