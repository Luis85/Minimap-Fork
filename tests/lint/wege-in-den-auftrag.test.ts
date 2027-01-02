/**
 * Regeltest (agenten-zugriff/65): die Wege, auf denen Minimap einem Agenten Dateien gibt, ohne dass er ein Werkzeug ruft.
 * Jede Stelle steht mit genau einer Angabe in der Liste; eine neue ohne Zeile macht ihn rot.
 *
 * Erkannt werden drei Arten von Stellen in `src/main`, ohne Kommentare:
 * - Kopien: ein Aufruf einer der Funktionen `COPIES`, die eine Datei in einen Worktree legen.
 * - Übertragungen: ein Modul, das Dateitext aus einem Ordner liest und in einen anders genannten schreibt
 *   (`createExclusive`, `writeText`, `update`); verglichen wird das erste Argument der Aufrufe.
 * - Text: ein Modul, das einen Leser (`READERS`) nennt, gleich ob als Aufruf, destrukturiert oder weitergereicht, und
 *   selbst einen Auftrag baut (`PROMPTS`), oder von dem ein Modul, das einen Auftrag baut, etwas mit Namen einbindet,
 *   auch über einen Einstieg (`index.ts`).
 * Zu „durch die Regel“ gehört das Modul, das nach dem Datenordner fragt, und wie oft es das tut (`QUESTIONS`): Fällt eine
 * von mehreren Fragen weg, ist der Test auch rot. Kommt eine dazu, zählt man sie dort mit.
 *
 * Nicht erkannt wird, was erst zur Laufzeit zusammenkommt: ein Leser, den der Zusammenbau als Dienst hineinreicht. Diese
 * Wege stehen in `INJECTED`; dort fällt nur auf, wenn eine Frage verschwindet, kein neuer Weg. Ebenso wenig erkennt er
 * - eine Kopie unter anderem Namen, bei der Lesen und Schreiben in zwei Modulen stehen, denselben Ordner unter einem Namen
 *   lesen und schreiben oder ihren Leser oder Schreiber vorher umbenennen,
 * - Lesen über `node:fs` in einem Adapter und einen Umweg über zwei Module ohne Auftrag,
 * - eine Frage, die stehen bleibt, deren Antwort aber niemand nutzt, etwa ein Lesen am übergebenen Port vorbei.
 * Ob die Stelle wirklich dicht ist, sagt die gemeinsame Probe (`tests/unit/main/data-folder/`,
 * `tests/unit/main/app/data-folder/`).
 */
import { posix } from 'node:path'
import { describe, expect, it } from 'vitest'
import { sources } from './quellen'

type Way =
  /** Die Frage nach dem Datenordner steht in `asked`. */
  | { by: 'durch die Regel'; asked: string }
  | { by: 'Auswahl des Menschen' | 'eigener Bestand'; why: string }
  /** Der Erkenner trifft sie, ihr Text kommt aber in keinen Auftrag. */
  | { by: 'kein Auftrag'; why: string }
  /** Ein anderes Ticket stellt die Frage. */
  | { by: 'noch offen'; why: string }

const COPIES = ['copyFile', 'copyPlainFile', 'copyIncluded', 'copyTicket', 'copyTickets', 'copyMissing', 'intoWorktree']
/** Was Dateitext gibt: Methoden der Ports, ohne Anführung (`Pick<…, 'readText'>` ist nur ein Typ). */
const READERS = 'readText|readBytes|readLines|readTextAt|readTextInside|readStartInside|readReviewFile|reviewRead'
const READS = new RegExp(`(?<!['"\\w])(?:${READERS})(?!['"\\w])|\\[['"](?:${READERS})['"]\\]`)
const READ_CALL = new RegExp(`\\b(?:${READERS})(?:\\?\\.)?\\(`, 'g')
const WRITE_CALL = /\.(?:createExclusive|writeText)\(|[fF]iles\)?\.update\(/g
const PROMPTS = /shared\/prompts\/|\bprompt\s*[:,]|\bprompt =|systemPrompt|instructions:/
/** Fragt das Modul nach dem Datenordner? */
const ASKS =
  /\b(?:agentView|forAgents|closedEvents)\(|\b(?:dataFolder|rule)\??\.(?:closed|closedUnder|closedInRepository)\b/g

const plugin = (name: string) => `src/main/ipc/plugins/${name}/index.ts`
const rule = (asked: string): Way => ({ by: 'durch die Regel', asked })

const COPY_WAYS: Readonly<Record<string, Way>> = {
  'src/main/git/prepare-worktree.ts: copyIncluded': rule('src/main/git/prepare-worktree.ts'),
  'src/main/git/prepare-worktree.ts: copyPlainFile': rule('src/main/git/prepare-worktree.ts'),
  'src/main/git/new-worktree.ts: copyTicket': rule('src/main/git/new-worktree.ts'),
  'src/main/git/new-worktree.ts: copyFile': rule('src/main/git/new-worktree.ts'),
  'src/main/autopilot/start-ticket.ts: intoWorktree': rule('src/main/autopilot/start-files.ts'),
  'src/main/pull-requests/index.ts: copyTickets': rule('src/main/pull-requests/package-tickets.ts'),
  'src/main/pull-requests/create.ts: copyTickets': rule('src/main/pull-requests/package-tickets.ts'),
  'src/main/pull-requests/package-tickets.ts: copyMissing': rule('src/main/pull-requests/package-tickets.ts')
}

/** Dateitext, der von einem Ordner in einen anderen geht. */
const TRANSFER_WAYS: Readonly<Record<string, Way>> = {
  'src/main/adapters/extension-tools/offline.ts': rule('src/main/adapters/extension-tools/folder.ts'),
  'src/main/autopilot/start-files.ts': rule('src/main/autopilot/start-files.ts'),
  'src/main/interaction-frame/document-adoption.ts': rule('src/main/interaction-frame/document-adoption.ts'),
  'src/main/interaction-frame/studio-exchange.ts': rule(plugin('interactions')),
  'src/main/pull-requests/package-tickets.ts': rule('src/main/pull-requests/package-tickets.ts'),
  'src/main/sandbox/sandboxes.ts': {
    by: 'eigener Bestand',
    why: 'die Merkdatei der Sandbox, die Minimap selbst schreibt'
  },
  'src/main/setup/project-kit.ts': rule('src/main/setup/project-kit.ts'),
  'src/main/setup/setup.ts': { by: 'eigener Bestand', why: 'die persönlichen Vorlagen des Nutzers, die er sieht' },
  'src/main/studio/design-systems-read.ts': rule(plugin('design-studio')),
  'src/main/studio/handoff-write.ts': rule(plugin('design-studio')),
  'src/main/work-contexts/exchange-write.ts': {
    by: 'Auswahl des Menschen',
    why: 'schreibt den bestätigten Text und liest danach dieselbe Datei zur Kontrolle'
  },
  'src/main/workflow/point-evidence.ts': {
    by: 'Auswahl des Menschen',
    why: 'legt das gewählte Bild neben das Ticket, das es liest'
  },
  'src/main/workflow/templates.ts': rule('src/main/workflow/templates.ts'),
  'src/main/workflow/write-ticket.ts': {
    by: 'kein Auftrag',
    why: 'liest `spec.md` nur auf „eingestellt“, ehe es schreibt'
  }
}

const assistants = rule(plugin('studio-assistants'))
const setup = 'schreibt die Dateien der Einrichtung in den Ordner; der Nutzer sieht sie vorher'
const TEXT_WAYS: Readonly<Record<string, Way>> = {
  'src/main/adapters/claude-native/project-skills.ts': rule('src/main/adapters/claude-native/project-skills.ts'),
  'src/main/adapters/ollama/prompt.ts': rule('src/main/adapters/ollama/prompt.ts'),
  'src/main/agent-inbox/profile-writer.ts': {
    by: 'kein Auftrag',
    why: 'vergleicht nur die Fassung des Profils, ehe es das geänderte schreibt'
  },
  'src/main/agent-profiles/read.ts': rule('src/main/agent-profiles/read.ts'),
  'src/main/agents/journal.ts': rule('src/main/agents/journal.ts'),
  'src/main/autopilot/start-files.ts': rule('src/main/autopilot/start-files.ts'),
  'src/main/autopilot/start-ticket.ts': {
    by: 'kein Auftrag',
    why: 'vergleicht nur die Fassung des Tickets im Worktree; den Text liest `start-files.ts`'
  },
  'src/main/git/every-worktree.ts': {
    by: 'kein Auftrag',
    why: 'liest `gitdir` und `HEAD` der Worktrees im Git-Ordner, nur für ja oder nein'
  },
  'src/main/git/rebase-plan.ts': { by: 'kein Auftrag', why: 'liest den Stand eines Rebase aus dem Git-Ordner' },
  'src/main/ipc/routes/all.ts': { by: 'kein Auftrag', why: 'reicht den Port nur weiter' },
  'src/main/ipc/routes/clipboard.ts': { by: 'kein Auftrag', why: 'liest die Zwischenablage, keine Datei' },
  'src/main/ipc/routes/extension-api.ts': rule('src/main/ipc/routes/extension-api.ts'),
  'src/main/local-agent/own-tool.ts': rule('src/main/local-agent/index.ts'),
  'src/main/device-sessions/idea-draft.ts': rule('src/main/device-sessions/idea-draft.ts'),
  'src/main/device-sessions/wake-file.ts': rule('src/main/device-sessions/wake-file.ts'),
  'src/main/sessions/independent-review.ts': rule('src/main/sessions/independent-review.ts'),
  'src/main/sessions/native-checkpoints.ts': { by: 'kein Auftrag', why: 'zeigt dem Nutzer die Änderungen eines Turns' },
  'src/main/sessions/native-context.ts': {
    by: 'Auswahl des Menschen',
    why: 'Dateien und Zeilen, die er im Composer an seine Nachricht hängt'
  },
  'src/main/sessions/native-review.ts': {
    by: 'Auswahl des Menschen',
    why: 'zeigt ihm den Diff; in die Nachricht kommt die Zeile, die er markiert'
  },
  'src/main/setup/setup.ts': { by: 'kein Auftrag', why: setup },
  'src/main/studio-assistants/idea-files.ts': assistants,
  'src/main/studio/idea-design-system.ts': assistants,
  'src/main/studio/handoff-write.ts': rule(plugin('design-studio')),
  'src/main/whiteboards/whiteboard-files.ts': {
    by: 'kein Auftrag',
    why: 'zeigt und speichert das Whiteboard im Fenster'
  },
  'src/main/workflow/entries.ts': { by: 'kein Auftrag', why: setup },
  'src/main/workflow/read.ts': { by: 'kein Auftrag', why: setup },
  'src/main/workflow/repo-config.ts': { by: 'kein Auftrag', why: setup }
}

/** Wege, die der Zusammenbau als Dienst hineinreicht: Weg → Modul, das fragt. */
const INJECTED: Readonly<Record<string, Way>> = {
  'Prompts der Workflows': rule('src/main/workflows/files.ts'),
  'Session-Vorlagen des Projekts': rule('src/main/workflow/templates.ts'),
  'Einträge der Pull Requests': rule('src/main/pull-requests/record-memory.ts'),
  'Branch einer beschädigten Akte': rule('src/main/pull-requests/files.ts'),
  'Auftrag und seine Quellen': rule('src/main/workflow/assignment.ts'),
  'Diff einer unabhängigen Review': rule('src/main/app/wire-reviews.ts'),
  'Übernahme in ein Dokument': rule('src/main/interaction-frame/document-adoption.ts'),
  'Chats und Profile der Inbox': rule(plugin('inbox')),
  'Inbox als eigener Prozess': rule('src/main/app/inbox-stdio.ts'),
  'Vorlagen und Dokumente der Interaktionsseiten': rule(plugin('interactions')),
  'DESIGN.md, Fassungen und Prototypen des Studios': rule(plugin('design-studio')),
  'Personas und Ideen der Assistenten': assistants,
  'Persönliche Vorlagen, Texte der Prompts, Verlauf, Wissensquellen, --mcp-config': {
    by: 'eigener Bestand',
    why: 'Minimaps Dienste lesen sie über ihre Ports, keine Datei der Umgebung'
  },
  'Ziele der Dienstschritte eines Workflows': rule('src/main/app/workflow-actors.ts'),
  'Pfade der Warteknoten eines Workflows': rule('src/main/workflows/triggers/sources.ts'),
  'Felder eines Ereignisses in den Eingaben eines Laufs': rule('src/main/ipc/routes/all.ts'),
  'Vermerk an der Laufgrenze im Worktree': rule('src/main/autopilot/limit-note.ts'),
  'Titel und Text eines Tickets beim Start im Dialog': rule('src/main/workflow/closed-ticket.ts'),
  'Ereignisse für den Haupt-Teil einer Erweiterung': rule('src/main/ipc/routes/all.ts'),
  'Ereignisse über `events_since`': rule('src/main/ipc/routes/extension-events.ts'),
  'Diff für einen Commit-Vorschlag': { by: 'noch offen', why: 'die Frage stellt git/09' }
}

/** Wie oft ein Modul nach dem Datenordner fragt, wenn es mehr als einmal ist. */
const QUESTIONS: Readonly<Record<string, number>> = {
  'src/main/autopilot/start-files.ts': 4,
  'src/main/git/new-worktree.ts': 2,
  'src/main/git/prepare-worktree.ts': 3,
  'src/main/ipc/plugins/design-studio/index.ts': 2,
  'src/main/ipc/plugins/inbox/index.ts': 2,
  'src/main/ipc/plugins/studio-assistants/index.ts': 2,
  'src/main/ipc/routes/all.ts': 2,
  'src/main/ipc/routes/extension-api.ts': 2,
  'src/main/workflow/closed-ticket.ts': 2
}

interface Source {
  file: string
  text: string
}
const bare = (text: string) => text.replace(/\/\*[\s\S]*?\*\/|(?<!:)\/\/.*/g, '')
const mainSources: readonly Source[] = sources
  .filter(({ file }) => file.startsWith('src/main/') && file.endsWith('.ts'))
  .map(({ file, text }) => ({ file, text: bare(text) }))
/** Der Port, seine Adapter und die Regel selbst sind kein Weg. */
const isPort = (file: string) => /^src\/main\/(ports|data-folder|adapters\/node-files)\//.test(file)

function copiesIn({ file, text }: Source): string[] {
  if (isPort(file)) return []
  const called = COPIES.filter((name) => {
    // Eine Deklaration ist kein Aufruf.
    const calls = text.replace(new RegExp(`function ${name}\\(`, 'g'), '')
    return new RegExp(`\\b${name}\\(`).test(calls)
  })
  return called.map((name) => `${file}: ${name}`)
}

/** Der Text des ersten Arguments ab `from`, bis zum Komma oder zur Klammer auf derselben Ebene. */
function firstArgument(text: string, from: number): string {
  let depth = 0
  let end = from
  for (; end < text.length; end++) {
    const char = text.charAt(end)
    if (depth === 0 && ',)]}'.includes(char)) break
    if ('([{'.includes(char)) depth++
    else if (')]}'.includes(char)) depth--
  }
  return text.slice(from, end).trim()
}

/** Liest das Modul aus einem Ordner und schreibt in einen anders genannten? */
function transfers({ file, text }: Source): string[] {
  if (isPort(file)) return []
  const roots = (call: RegExp) =>
    [...text.matchAll(call)].map((found) => firstArgument(text, found.index + found[0].length)).filter(Boolean)
  const from = roots(READ_CALL)
  return roots(WRITE_CALL).some((to) => from.some((root) => root !== to)) ? [file] : []
}

function textWays(all: readonly Source[]): string[] {
  const byFile = new Map(all.map((source) => [source.file, source.text]))
  const resolved = (from: string, spec: string) => {
    const base = posix.join(posix.dirname(from), spec)
    return [`${base}.ts`, `${base}/index.ts`].find((file) => byFile.has(file))
  }
  const named = (list: string) =>
    list
      .split(',')
      .map((part) => part.trim())
      .filter((part) => part && !part.startsWith('type '))
      .map((part) => part.split(' as ').map((name) => name.trim()))
  /** Das Modul, das `name` erklärt, durch die Einstiege hindurch. */
  function originOf(name: string, file: string, depth = 0): string {
    for (const [, list = '', spec = ''] of (byFile.get(file) ?? '').matchAll(/export \{([^}]*)\} from '(\.[^']+)'/g))
      for (const parts of named(list)) {
        const next = parts.at(-1) === name && depth < 5 ? resolved(file, spec) : undefined
        if (next) return originOf(parts[0]!, next, depth + 1)
      }
    return file
  }
  const readers = new Set(all.filter(({ file, text }) => !isPort(file) && READS.test(text)).map(({ file }) => file))
  const found = new Set<string>()
  for (const { file, text } of all.filter((source) => PROMPTS.test(source.text))) {
    if (readers.has(file)) found.add(file)
    for (const [, list = '', spec = ''] of text.matchAll(/import (?!type )(?:\w+, )?\{([^}]*)\} from '(\.[^']+)'/g)) {
      const target = resolved(file, spec)
      for (const [name = ''] of target ? named(list) : []) {
        const origin = originOf(name, target!)
        if (readers.has(origin)) found.add(origin)
      }
    }
  }
  return [...found].sort()
}

/** Stellen ohne Zeile, Zeilen ohne Stelle. */
const gaps = (found: readonly string[], rows: Readonly<Record<string, Way>>) => ({
  ohneZeile: found.filter((place) => !Object.hasOwn(rows, place)),
  ohneStelle: Object.keys(rows).filter((place) => !found.includes(place))
})
const closed = { ohneZeile: [], ohneStelle: [] }

const asksIn = (text: string): number => text.match(ASKS)?.length ?? 0

/** Module hinter „durch die Regel“, die anders oft nach dem Datenordner fragen als gezählt: `Modul: jetzt statt gezählt`. */
function silent(rows: Readonly<Record<string, Way>>, all: readonly Source[]): string[] {
  const asked = new Set(Object.values(rows).flatMap((way) => (way.by === 'durch die Regel' ? [way.asked] : [])))
  return [...asked].flatMap((module) => {
    const now = asksIn(all.find(({ file }) => file === module)?.text ?? '')
    const counted = QUESTIONS[module] ?? 1
    return now === counted ? [] : [`${module}: ${now} statt ${counted}`]
  })
}
/** Dasselbe Modul kann Text übertragen und in einen Auftrag geben. */
const transferRows = Object.fromEntries(
  Object.entries(TRANSFER_WAYS).map(([file, way]) => [`${file}: Übertragung`, way])
)
const ALL_WAYS = { ...COPY_WAYS, ...transferRows, ...TEXT_WAYS, ...INJECTED }

describe('Wege ohne Werkzeugaufruf (agenten-zugriff/65)', () => {
  it('jede Kopie in einen Worktree hat ihre Zeile', () => {
    expect(gaps(mainSources.flatMap(copiesIn), COPY_WAYS)).toEqual(closed)
  })

  it('jede Übertragung von Dateitext in einen anderen Ordner hat ihre Zeile', () => {
    expect(gaps(mainSources.flatMap(transfers), TRANSFER_WAYS)).toEqual(closed)
  })

  it('jede Stelle, an der Dateitext in einen Auftrag kommt, hat ihre Zeile', () => {
    expect(gaps(textWays(mainSources), TEXT_WAYS)).toEqual(closed)
  })

  it('„durch die Regel“ fragt auch nach dem Datenordner', () => {
    expect(silent(ALL_WAYS, mainSources)).toEqual([])
  })
})

describe('Gegenproben', () => {
  const reader: Source = {
    file: 'src/main/probe/lesen.ts',
    text: "export const notiz = (files) => files.readText('a', 'b')"
  }

  it('ein neuer Aufrufer einer Kopie', () => {
    const caller = { file: 'src/main/probe/start.ts', text: 'await copyTickets(parts, a, b)' }
    expect(gaps([...mainSources, caller].flatMap(copiesIn), COPY_WAYS).ohneZeile).toEqual([
      'src/main/probe/start.ts: copyTickets'
    ])
    expect(copiesIn({ ...caller, text: 'async function copyTickets(parts) {}' })).toEqual([])
  })

  it('eine neue Stelle, die Dateitext in einen Auftrag setzt: selbst, daneben und durch einen Einstieg', () => {
    const own = { ...reader, text: `${reader.text}\nexport const auftrag = { prompt: await notiz(files) }` }
    expect(gaps(textWays([...mainSources, own]), TEXT_WAYS).ohneZeile).toEqual([reader.file])
    const composer = (spec: string) => ({
      file: 'src/main/probe/auftrag.ts',
      text: `import { notiz as text } from '${spec}'\nstart({ prompt: await text(files) })`
    })
    expect(gaps(textWays([...mainSources, reader, composer('./lesen')]), TEXT_WAYS).ohneZeile).toEqual([reader.file])
    const entry = { file: 'src/main/probe/index.ts', text: "export { notiz } from './lesen'" }
    const far = { ...composer('../probe'), file: 'src/main/anderswo/auftrag.ts' }
    expect(gaps(textWays([...mainSources, reader, entry, far]), TEXT_WAYS).ohneZeile).toEqual([reader.file])
  })

  it('Kommentare und Typen sind keine Stelle', () => {
    const typed = { file: 'src/main/probe/typ.ts', text: "import type { notiz } from './lesen'\nstart({ prompt: '' })" }
    expect(textWays([reader, typed])).toEqual([])
    expect(copiesIn({ file: 'src/main/probe/x.ts', text: bare('// copyFile(a, b)\n/* copyTicket(a) */') })).toEqual([])
  })

  it('eine Zeile „durch die Regel“, deren Modul nicht mehr fragt', () => {
    const without = mainSources.map((source) =>
      source.file === 'src/main/workflows/files.ts'
        ? { ...source, text: source.text.replaceAll('agentView(', '(') }
        : source
    )
    expect(silent(INJECTED, without)).toEqual(['src/main/workflows/files.ts: 0 statt 1'])
  })

  it('ein Leser, der destrukturiert oder umbenannt in einen Auftrag geht (M2-73)', () => {
    for (const taken of [
      'const { readText } = files\nconst text = await readText(a, b)',
      'const { readText: lies } = files\nconst text = await lies(a, b)',
      'const lies = files.readText\nconst text = await lies(a, b)',
      "const text = await files['readText'](a, b)"
    ]) {
      const place = { file: 'src/main/probe/start.ts', text: `${taken}\nstart({ prompt: text })` }
      expect(gaps(textWays([...mainSources, place]), TEXT_WAYS).ohneZeile, taken).toEqual([place.file])
    }
    const typed = { file: 'src/main/probe/typ.ts', text: "type P = Pick<Files, 'readText'>\nstart({ prompt: '' })" }
    expect(textWays([typed])).toEqual([])
  })

  it('lesen und mit createExclusive in einen Worktree schreiben (M2-73)', () => {
    const place = {
      file: 'src/main/probe/mitgeben.ts',
      text: 'const read = await files.readText(environment, entry)\nawait files.createExclusive(gitFolder(tree), entry, read.text)'
    }
    expect(gaps([...mainSources, place].flatMap(transfers), TRANSFER_WAYS).ohneZeile).toEqual([place.file])
    // Auch wenn das Modul vorher nachsieht, was im Worktree schon liegt.
    const looking = { ...place, text: `await files.readText(gitFolder(tree), entry)\n${place.text}` }
    expect(transfers(looking)).toEqual([place.file])
    expect(transfers({ ...place, text: 'files.readText(root, a)\nfiles.createExclusive(root, b, text)' })).toEqual([])
  })

  it('agentView an nur einer von mehreren Stellen entfernt (M2-73)', () => {
    const file = 'src/main/autopilot/start-files.ts'
    const without = mainSources.map((source) =>
      source.file === file
        ? {
            ...source,
            text: source.text.replace('agentView(files).readText(base, entry)', 'files.readText(base, entry)')
          }
        : source
    )
    expect(silent(ALL_WAYS, without)).toEqual([`${file}: 3 statt 4`])
  })
})
