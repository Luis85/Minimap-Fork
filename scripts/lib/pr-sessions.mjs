// Signale aus den Claude-Code-Sitzungen, Commits und CI-Läufen eines Pull Requests für `pr-retro`
// (`npm run pr:sitzungen`). Nur Zählungen und Kennungen: kein Text aus Nachrichten, keine Argumente aus Befehlen,
// keine Pfade unter dem Home-Ordner. Das Zeilenformat der Transkripte ist intern und kann sich mit jedem Release
// von Claude Code ändern; darum wird jedes Feld geprüft und Unbekanntes übergangen.

/** Die Marke, die Claude Code einträgt, wenn der Nutzer einen Lauf abbricht (Esc), auch „… for tool use“. */
const INTERRUPTED = /^\[Request interrupted by user[^\]]*\]$/

/** Einschübe in Eingaben, die das Harness anhängt (Erinnerungen, Benachrichtigungen, Ausgaben lokaler Befehle). */
const HIDDEN_BLOCKS = /<([a-z-]+)>[\s\S]*?<\/\1>/g

/** Anfänge, mit denen eine Nachricht des Nutzers eine Antwort korrigiert (Heuristik, Deutsch und Englisch). */
const CORRECTION_START =
  /^(no\b|nope\b|nein\b|stop\b|wait\b|warte\b|halt\b|don'?t\b|do not\b|nicht\b|falsch\b|wrong\b|actually\b|eigentlich\b|instead\b|stattdessen\b|undo\b|revert\b|that'?s not\b|das ist nicht\b|das war nicht\b|you (forgot|missed|didn'?t)\b|du hast (vergessen|nicht)\b)/

/** Wendungen mitten in einer Nachricht, die auf eine Korrektur deuten. */
const CORRECTION_ANYWHERE = /\b(i said|i told you|ich sagte|hab(e)? (doch|ja) gesagt|not what i|nicht was ich)\b/

const DAY = 24 * 60 * 60 * 1000

/**
 * @param {unknown} value
 * @returns {value is Record<string, unknown>}
 */
function isRecord(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/** @param {unknown} value */
function stringOr(value, fallback = '') {
  return typeof value === 'string' ? value : fallback
}

/**
 * Der Ordnername, unter dem Claude Code die Sitzungen eines Ordners ablegt: jedes Zeichen außer Buchstaben und
 * Ziffern wird `-` (`C:\Projects\Minimap\.claude` → `C--Projects-Minimap--claude`).
 * @param {string} path
 */
export function encodeProjectDir(path) {
  return path.replace(/[\\/]+$/, '').replace(/[^A-Za-z0-9]/g, '-')
}

/**
 * Zerlegt eine JSONL-Datei in Zeilen-Objekte; unlesbare Zeilen (etwa die letzte einer laufenden Sitzung) zählen nur.
 * Zeilen mit gleicher `uuid` (nach einer Kompaktierung erhalten) zählen einmal.
 * @param {string} text
 */
export function parseLines(text) {
  /** @type {Record<string, unknown>[]} */
  const lines = []
  const seen = new Set()
  let bad = 0
  for (const raw of text.split('\n')) {
    if (!raw.trim()) continue
    let value
    try {
      value = JSON.parse(raw)
    } catch {
      bad++
      continue
    }
    if (!isRecord(value)) {
      bad++
      continue
    }
    const uuid = value['uuid']
    if (typeof uuid === 'string') {
      if (seen.has(uuid)) continue
      seen.add(uuid)
    }
    lines.push(value)
  }
  return { lines, bad }
}

/**
 * Gehört der Branch zum PR: der Kopf-Branch, ein Teil-Branch `pr-<n>/…` oder einer der ausdrücklich genannten?
 * @param {string} branch
 * @param {{ head: string, number?: number, also?: string[] }} pr
 */
export function branchOfPr(branch, pr) {
  if (!branch) return false
  if (branch === pr.head) return true
  if (pr.number !== undefined && branch.startsWith(`pr-${pr.number}/`)) return true
  return (pr.also ?? []).includes(branch)
}

/** @param {unknown} content */
function textOf(content) {
  if (typeof content === 'string') return content
  if (!Array.isArray(content)) return ''
  return content.map((block) => (isRecord(block) && typeof block['text'] === 'string' ? block['text'] : '')).join(' ')
}

/** @param {unknown} content */
function blocksOf(content) {
  return Array.isArray(content) ? content.filter(isRecord) : []
}

/**
 * Der Text einer Nachricht, die ein Mensch schrieb, ohne die Einschübe des Harness; sonst `undefined`.
 * Neuere Fassungen tragen `origin.kind`; ältere erkennt die Heuristik (kein Meta, kein Werkzeugergebnis, kein Tag).
 * @param {Record<string, unknown>} line
 */
export function humanText(line) {
  if (line['type'] !== 'user' || line['isMeta'] === true || line['isCompactSummary'] === true) return undefined
  // In einem Subagenten schreibt die aufrufende Sitzung, nie ein Mensch.
  if (line['isSidechain'] === true) return undefined
  const message = isRecord(line['message']) ? line['message'] : {}
  const content = message['content']
  if (blocksOf(content).some((block) => block['type'] === 'tool_result')) return undefined
  const text = textOf(content)
  const origin = isRecord(line['origin']) ? line['origin'] : undefined
  if (origin) return origin['kind'] === 'human' ? text.replace(HIDDEN_BLOCKS, '').trim() : undefined
  const trimmed = text.trim()
  if (!trimmed || trimmed.startsWith('<') || INTERRUPTED.test(trimmed)) return undefined
  if (trimmed.startsWith('This session is being continued')) return undefined
  return trimmed
}

/**
 * Deutet die Nachricht auf eine Korrektur der vorigen Antwort? Grobe Heuristik, zählt nur.
 * @param {string} text
 */
export function isCorrection(text) {
  const start = text.trim().toLowerCase().slice(0, 200)
  return CORRECTION_START.test(start) || CORRECTION_ANYWHERE.test(start)
}

const SAFE_TOKEN = /^[\w.:@/-]+$/

/** @param {string} token */
function base(token) {
  return (token.split(/[\\/]/).pop() ?? token).replace(/\.(exe|cmd|ps1|bat)$/i, '')
}

/**
 * Der Schlüssel eines Shell-Befehls ohne Argumente: Programm und Unterbefehl (`npm run check:fast`, `gh pr checks`,
 * `git push`, `node pr-record.mjs`). Vorangestellte `cd …`-Teile und Umgebungsvariablen fallen weg.
 * @param {string} command
 */
export function commandKey(command) {
  const segments = command
    .split(/&&|\|\||;|\n/)
    .map((segment) => (segment.split('|')[0] ?? '').trim())
    .filter(
      (segment) => segment && !/^(cd|pushd|set|export|Set-Location)\b/i.test(segment) && !/^\$env:/i.test(segment)
    )
  const first = segments[0] ?? ''
  const quoted = /^(["'])(.*?)\1\s*(.*)$/.exec(first)
  const tokens = (quoted ? [quoted[2] ?? '', ...(quoted[3] ?? '').split(/\s+/)] : first.split(/\s+/))
    .map((token) => token.replace(/^["']|["']$/g, ''))
    .filter((token) => token && !/^[A-Z_][A-Z0-9_]*=/.test(token))
  const program = tokens[0] ? base(tokens[0]) : ''
  if (!program || !SAFE_TOKEN.test(program)) return '?'
  const rest = tokens.slice(1)
  const word = (/** @type {string | undefined} */ token) =>
    token && /^[a-z][\w:.-]*$/i.test(token) ? token : undefined
  /** @type {(string | undefined)[]} */
  let parts
  if (['npm', 'pnpm', 'yarn'].includes(program) && rest[0] === 'run') parts = [program, 'run', word(rest[1])]
  else if (program === 'gh') parts = [program, word(rest[0]), word(rest[1])]
  else if (program === 'node' && rest[0]) parts = [program, SAFE_TOKEN.test(base(rest[0])) ? base(rest[0]) : undefined]
  else parts = [program, word(rest[0])]
  return parts.filter(Boolean).join(' ')
}

/** @param {unknown} value */
function time(value) {
  const ms = typeof value === 'string' ? Date.parse(value) : Number.NaN
  return Number.isNaN(ms) ? undefined : ms
}

/**
 * @typedef {{ slowToolMs?: number, idleMs?: number, since?: number, until?: number, wholeSession?: boolean }} Limits
 */

/**
 * Zählt die Signale einer Sitzung (oder eines Subagenten). Eine Sitzung tritt dem PR mit ihrer ersten Zeile auf
 * dessen Branch (oder ihrem `pr-link`) bei; was davor lag, gehörte zu anderer Arbeit im selben Ordner und zählt nicht
 * (`wholeSession` zählt alles, etwa für Subagenten). Nur Zeilen im Zeitfenster `since`…`until` zählen.
 * @param {Record<string, unknown>[]} allLines
 * @param {{ head: string, number?: number, also?: string[] }} pr
 * @param {Limits} [limits]
 */
export function summarizeSession(allLines, pr, limits = {}) {
  const slowToolMs = limits.slowToolMs ?? 5 * 60 * 1000
  const idleMs = limits.idleMs ?? 30 * 60 * 1000
  const joined = allLines.findIndex(
    (line) =>
      branchOfPr(stringOr(line['gitBranch']), pr) ||
      (line['type'] === 'pr-link' && pr.number !== undefined && line['prNumber'] === pr.number)
  )
  const lines = allLines.slice(limits.wholeSession || joined === -1 ? 0 : joined).filter((line) => {
    const at = time(line['timestamp'])
    if (at === undefined) return true
    return (limits.since === undefined || at >= limits.since) && (limits.until === undefined || at <= limits.until)
  })
  /** @type {Map<string, { key: string, at: number | undefined, tool: string }>} */
  const calls = new Map()
  /** @type {Record<string, number>} */
  const failing = {}
  /** @type {Record<string, number>} */
  const skills = {}
  /** @type {Record<string, number>} */
  const tools = {}
  const otherBranches = new Set()
  const s = {
    prLinked: false,
    matchedLines: 0,
    humanMessages: 0,
    corrections: 0,
    assistantMessages: 0,
    toolCalls: 0,
    toolErrors: 0,
    rejections: 0,
    interruptions: 0,
    compactions: 0,
    slowTools: 0,
    ciChecks: 0,
    ciFailuresSeen: 0
  }
  /** @type {number[]} */
  const stamps = []
  for (const line of lines) {
    const branch = stringOr(line['gitBranch'])
    if (branch && branchOfPr(branch, pr)) s.matchedLines++
    else if (branch) otherBranches.add(branch)
    if (line['type'] === 'pr-link' && pr.number !== undefined && line['prNumber'] === pr.number) s.prLinked = true
    if (line['type'] === 'system' && line['subtype'] === 'compact_boundary') s.compactions++
    const at = time(line['timestamp'])
    if ((line['type'] === 'user' || line['type'] === 'assistant') && at !== undefined) stamps.push(at)
    const message = isRecord(line['message']) ? line['message'] : {}
    if (line['type'] === 'assistant') {
      s.assistantMessages++
      for (const block of blocksOf(message['content'])) {
        if (block['type'] !== 'tool_use') continue
        s.toolCalls++
        const name = stringOr(block['name'], '?')
        tools[name] = (tools[name] ?? 0) + 1
        const input = isRecord(block['input']) ? block['input'] : {}
        if (name === 'Skill' && typeof input['skill'] === 'string')
          skills[input['skill']] = (skills[input['skill']] ?? 0) + 1
        const key = typeof input['command'] === 'string' ? commandKey(input['command']) : name
        calls.set(stringOr(block['id']), { key, at, tool: name })
      }
      continue
    }
    if (line['type'] !== 'user') continue
    const human = humanText(line)
    if (human !== undefined) {
      s.humanMessages++
      if (isCorrection(human)) s.corrections++
    }
    if (INTERRUPTED.test(textOf(message['content']).trim())) s.interruptions++
    for (const block of blocksOf(message['content'])) {
      if (block['type'] !== 'tool_result') continue
      const call = calls.get(stringOr(block['tool_use_id']))
      const text = textOf(block['content']).trim()
      if (call?.at !== undefined && at !== undefined && at - call.at > slowToolMs) s.slowTools++
      const ci = call && /^(gh run|gh pr checks|npm run ci:fehler)/.test(call.key)
      if (ci) s.ciChecks++
      if (ci && /\b(fail|failed|failure|failing)\b/i.test(text)) s.ciFailuresSeen++
      if (INTERRUPTED.test(text)) s.interruptions++
      else if (
        line['toolDenialKind'] ||
        (isRecord(line['permissionDecision']) && line['permissionDecision']['decision'] === 'reject')
      )
        s.rejections++
      else if (block['is_error'] === true) {
        s.toolErrors++
        const key = call?.key ?? '?'
        failing[key] = (failing[key] ?? 0) + 1
      }
    }
  }
  stamps.sort((a, b) => a - b)
  let idleGaps = 0
  let idle = 0
  for (let i = 1; i < stamps.length; i++) {
    const gap = (stamps[i] ?? 0) - (stamps[i - 1] ?? 0)
    if (gap > idleMs) {
      idleGaps++
      idle += gap
    }
  }
  const start = stamps[0]
  const end = stamps.at(-1)
  const span = start !== undefined && end !== undefined ? end - start : 0
  return {
    ...s,
    start: start === undefined ? null : new Date(start).toISOString(),
    end: end === undefined ? null : new Date(end).toISOString(),
    activeMinutes: Math.round((span - idle) / 60000),
    idleGaps,
    otherBranches: [...otherBranches].sort(),
    failingCommands: failing,
    skills,
    tools
  }
}

/** @typedef {ReturnType<typeof summarizeSession>} SessionSummary */

/**
 * Gehört die Sitzung zum PR: eine Zeile auf seinem Branch oder die Verknüpfung `pr-link` mit seiner Nummer.
 * @param {SessionSummary} summary
 */
export function belongsToPr(summary) {
  return summary.prLinked || summary.matchedLines > 0
}

/** @param {Record<string, number>} target @param {Record<string, number>} source */
function addCounts(target, source) {
  for (const [key, count] of Object.entries(source)) target[key] = (target[key] ?? 0) + count
  return target
}

const SUMMED = /** @type {const} */ ([
  'humanMessages',
  'corrections',
  'toolCalls',
  'toolErrors',
  'rejections',
  'interruptions',
  'compactions',
  'slowTools',
  'ciChecks',
  'ciFailuresSeen'
])

/**
 * Fasst Sitzungen samt Subagenten zusammen. Ein Befehl gilt als wiederholt gescheitert ab zwei Fehlschlägen.
 * @param {{ id: string, summary: SessionSummary, subagents: { type: string, summary: SessionSummary }[] }[]} sessions
 */
export function totalsOf(sessions) {
  /** @type {Record<string, number>} */
  const totals = { sessions: sessions.length, mixedSessions: 0, subagents: 0, activeMinutes: 0, idleGaps: 0 }
  for (const key of SUMMED) totals[key] = 0
  /** @type {Record<string, number>} */
  const failing = {}
  /** @type {Record<string, number>} */
  const skills = {}
  /** @type {Record<string, number>} */
  const subagentTypes = {}
  for (const session of sessions) {
    if (session.summary.otherBranches.length > 0) totals['mixedSessions'] = (totals['mixedSessions'] ?? 0) + 1
    totals['activeMinutes'] = (totals['activeMinutes'] ?? 0) + session.summary.activeMinutes
    totals['idleGaps'] = (totals['idleGaps'] ?? 0) + session.summary.idleGaps
    for (const part of [session.summary, ...session.subagents.map((sub) => sub.summary)]) {
      for (const key of SUMMED) totals[key] = (totals[key] ?? 0) + part[key]
      addCounts(failing, part.failingCommands)
      addCounts(skills, part.skills)
    }
    totals['subagents'] = (totals['subagents'] ?? 0) + session.subagents.length
    for (const sub of session.subagents) subagentTypes[sub.type] = (subagentTypes[sub.type] ?? 0) + 1
  }
  const repeatedFailures = Object.fromEntries(
    Object.entries(failing)
      .filter(([, count]) => count >= 2)
      .sort((a, b) => b[1] - a[1])
  )
  return { totals, repeatedFailures, skills, subagentTypes }
}

/**
 * Commits des PR-Branches aus `git log --format=%H%x1f%P%x1f%aI%x1f%s <basis>..<kopf>`.
 * „Nachbesserungen“ ist eine Heuristik über die Betreffzeile.
 * @param {string} log
 * @param {number} [number]
 */
export function summarizeCommits(log, number) {
  const commits = log
    .split('\n')
    .filter((line) => line.trim())
    .map((line) => {
      const [hash = '', parents = '', date = '', subject = ''] = line.split('\x1f')
      return { hash, merge: parents.trim().split(/\s+/).length > 1, date, subject }
    })
  const merges = commits.filter((commit) => commit.merge)
  const plain = commits.filter((commit) => !commit.merge)
  const dates = commits
    .map((commit) => commit.date)
    .filter(Boolean)
    .sort()
  return {
    commits: commits.length,
    merges: merges.length,
    mainMerges: merges.filter((c) => /Merge (remote-tracking )?branch '(origin\/)?main'/.test(c.subject)).length,
    partMerges: number === undefined ? 0 : merges.filter((c) => c.subject.includes(`'pr-${number}/`)).length,
    reverts: plain.filter((c) => /^Revert\b/.test(c.subject)).length,
    fixups: plain.filter((c) =>
      /^(fixup!|squash!|amend!)|\b(fix|fixes|behebt|korrigiert|repariert|nachgezogen|nachtrag)\b/i.test(c.subject)
    ).length,
    first: dates[0] ?? null,
    last: dates.at(-1) ?? null
  }
}

/**
 * CI-Läufe aus `gh run list --branch <kopf> --json conclusion,status,workflowName`.
 * @param {unknown} runs
 */
export function summarizeRuns(runs) {
  const list = Array.isArray(runs) ? runs.filter(isRecord) : []
  /** @type {Record<string, number>} */
  const byConclusion = {}
  /** @type {Record<string, number>} */
  const failedByWorkflow = {}
  for (const run of list) {
    const conclusion = stringOr(run['conclusion']) || stringOr(run['status'], 'unknown')
    byConclusion[conclusion] = (byConclusion[conclusion] ?? 0) + 1
    if (conclusion === 'failure') {
      const name = stringOr(run['workflowName'], '?')
      failedByWorkflow[name] = (failedByWorkflow[name] ?? 0) + 1
    }
  }
  return { runs: list.length, byConclusion, failedByWorkflow }
}

/**
 * Die untere Zeitgrenze für die Suche nach Sitzungsdateien: zwei Tage vor dem ersten Commit oder der Anlage des PRs,
 * weil Entwurf und Grilling oft vor dem ersten Commit liegen. Gilt nur für das Änderungsdatum der Dateien;
 * Zeilen werden über den Branch zugeordnet.
 * @param {(string | null | undefined)[]} dates
 */
export function searchFrom(dates) {
  const times = dates.map(time).filter((t) => t !== undefined)
  return times.length ? Math.min(...times) - 2 * DAY : undefined
}

/** @param {Record<string, number>} counts @param {boolean} [sorted] */
function list(counts, sorted = true) {
  const entries = sorted ? Object.entries(counts).sort((a, b) => b[1] - a[1]) : Object.entries(counts)
  return entries.length ? entries.map(([key, count]) => `${key} ${count}`).join(', ') : 'keine'
}

/**
 * Der Bericht als Text: je Sitzung eine Zeile, dann Summen, Commits und CI. Nur Zählungen und Kennungen.
 * @param {{ pr: { head: string, number?: number }, sessions: { id: string, file: string, summary: SessionSummary, subagents: { type: string, summary: SessionSummary }[] }[], scanned: { dirs: number, files: number, badLines: number }, commits?: ReturnType<typeof summarizeCommits>, runs?: ReturnType<typeof summarizeRuns>, reviews?: { reviews: number, reviewComments: number, comments: number } }} report
 */
export function formatReport(report) {
  const { totals, repeatedFailures, skills, subagentTypes } = totalsOf(report.sessions)
  const out = [`PR ${report.pr.number ?? '-'} · ${report.pr.head}`, '']
  out.push(
    `Gesucht: ${report.scanned.dirs} Ordner, ${report.scanned.files} Dateien, ${report.scanned.badLines} unlesbare Zeilen`
  )
  out.push(
    '',
    'Sitzungen (Beginn · aktiv min · Nachrichten/Korrekturen · Aufrufe/Fehler/abgelehnt · Abbrüche · Kompaktierungen · Subagenten):'
  )
  for (const { id, file, summary: s, subagents } of report.sessions) {
    out.push(
      `- ${id} · ${s.start ?? '-'} · ${s.activeMinutes} · ${s.humanMessages}/${s.corrections} · ${s.toolCalls}/${s.toolErrors}/${s.rejections} · ${s.interruptions} · ${s.compactions} · ${subagents.length}` +
        (s.otherBranches.length ? ` · auch: ${s.otherBranches.join(', ')}` : '') +
        ` · ${file}`
    )
  }
  out.push('', `Summen: ${list(totals, false)}`)
  out.push(`Wiederholt gescheiterte Befehle: ${list(repeatedFailures)}`)
  out.push(`Skills: ${list(skills)}`)
  out.push(`Subagenten nach Typ: ${list(subagentTypes)}`)
  if (report.commits) {
    const numbers = /** @type {[string, number][]} */ (
      Object.entries(report.commits).filter(([, v]) => typeof v === 'number')
    )
    out.push(`Commits: ${list(Object.fromEntries(numbers), false)}`)
  }
  if (report.runs)
    out.push(
      `CI-Läufe: ${report.runs.runs} (${list(report.runs.byConclusion)}); rot je Workflow: ${list(report.runs.failedByWorkflow)}`
    )
  if (report.reviews) out.push(`Reviews: ${list(report.reviews, false)}`)
  return out.join('\n')
}
