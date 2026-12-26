/**
 * Regeltest (agenten-zugriff/65): die Wege, auf denen Minimap einem Agenten Dateien gibt, ohne dass er ein Werkzeug ruft.
 * Jede Stelle steht mit genau einer Angabe in der Liste; eine neue ohne Zeile macht ihn rot.
 *
 * Erkannt werden zwei Arten von Stellen in `src/main`, ohne Kommentare:
 * - Kopien: ein Aufruf einer der Funktionen `COPIES`, die eine Datei in einen Worktree legen.
 * - Text: ein Modul, das Dateitext liest (`READS`) und selbst einen Auftrag baut (`PROMPTS`), oder von dem ein Modul, das
 *   einen Auftrag baut, etwas mit Namen einbindet, auch über einen Einstieg (`index.ts`).
 * Zu „durch die Regel“ gehört das Modul, das nach dem Datenordner fragt; fragt es nicht mehr, ist der Test auch rot.
 *
 * Nicht erkannt wird, was erst zur Laufzeit zusammenkommt: ein Leser, den der Zusammenbau als Dienst hineinreicht. Diese
 * Wege stehen in `INJECTED`; dort fällt nur auf, wenn die Frage verschwindet, kein neuer Weg. Ebenso wenig erkennt er
 * eine Kopie unter anderem Namen, Lesen über `node:fs` in einem Adapter und einen Umweg über zwei Module ohne
 * Auftrag. Ob die Stelle wirklich dicht ist, sagt die gemeinsame Probe (`tests/unit/main/data-folder/`,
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
const READS = /\.(readText|readBytes|readLines|readTextAt|readStartInside|readReviewFile|reviewRead)\??\.?\(/
const PROMPTS = /shared\/prompts\/|\bprompt\s*[:,]|\bprompt =|systemPrompt|instructions:/
/** Fragt das Modul nach dem Datenordner? */
const ASKS = /\bagentView\(|\bforAgents\(|\bdataFolder\??\.(closed|closedUnder|closedInRepository)\b/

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

const assistants = rule(plugin('studio-assistants'))
const setup = 'schreibt die Dateien der Einrichtung in den Ordner; der Nutzer sieht sie vorher'
const TEXT_WAYS: Readonly<Record<string, Way>> = {
  'src/main/adapters/claude-native/project-skills.ts': rule('src/main/adapters/claude-native/project-skills.ts'),
  'src/main/adapters/ollama/prompt.ts': rule('src/main/adapters/ollama/prompt.ts'),
  'src/main/agent-profiles/read.ts': rule('src/main/agent-profiles/read.ts'),
  'src/main/agents/journal.ts': rule('src/main/agents/journal.ts'),
  'src/main/autopilot/start-files.ts': rule('src/main/autopilot/start-files.ts'),
  'src/main/autopilot/start-ticket.ts': {
    by: 'kein Auftrag',
    why: 'vergleicht nur die Fassung des Tickets im Worktree; den Text liest `start-files.ts`'
  },
  'src/main/ipc/routes/all.ts': { by: 'kein Auftrag', why: 'reicht den Port nur weiter' },
  'src/main/ipc/routes/clipboard.ts': { by: 'kein Auftrag', why: 'liest die Zwischenablage, keine Datei' },
  'src/main/ipc/routes/extension-api.ts': rule('src/main/ipc/routes/extension-api.ts'),
  'src/main/local-agent/own-tool.ts': rule('src/main/local-agent/index.ts'),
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
  'Einträge der Pull Requests': rule('src/main/pull-requests/files.ts'),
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
  'Diff für einen Commit-Vorschlag': { by: 'noch offen', why: 'die Frage stellt git/09' }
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

/** Zeilen „durch die Regel“, deren Modul nicht mehr nach dem Datenordner fragt. */
function silent(rows: Readonly<Record<string, Way>>, all: readonly Source[]): string[] {
  return Object.entries(rows).flatMap(([place, way]) => {
    if (way.by !== 'durch die Regel') return []
    const text = all.find(({ file }) => file === way.asked)?.text ?? ''
    return ASKS.test(text) ? [] : [place]
  })
}

describe('Wege ohne Werkzeugaufruf (agenten-zugriff/65)', () => {
  it('jede Kopie in einen Worktree hat ihre Zeile', () => {
    expect(gaps(mainSources.flatMap(copiesIn), COPY_WAYS)).toEqual(closed)
  })

  it('jede Stelle, an der Dateitext in einen Auftrag kommt, hat ihre Zeile', () => {
    expect(gaps(textWays(mainSources), TEXT_WAYS)).toEqual(closed)
  })

  it('„durch die Regel“ fragt auch nach dem Datenordner', () => {
    expect(silent({ ...COPY_WAYS, ...TEXT_WAYS, ...INJECTED }, mainSources)).toEqual([])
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
    expect(silent(INJECTED, without)).toEqual(['Prompts der Workflows'])
  })
})
