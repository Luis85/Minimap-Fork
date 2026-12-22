// Liest die Spur eines Plans aus den Dateien, die es ohnehin gibt: Anforderungen und Gates im Plan,
// `**Anforderungen:**` und Belege in den Tickets (docs/wertstrom/artefakte.md). Schreibt nichts.
import { posix } from 'node:path'

const PRIORITIES = ['muss', 'soll', 'kann']
const EMPTY = /^(?:|-|<.*>|unbekannt\.?)$/u

/** Der Text unter `## <Name>` bis zur nächsten Überschrift derselben Ebene, ohne Codeblöcke. */
function section(text, name) {
  const lines = text.replace(/```[\s\S]*?```/gu, '').split(/\r?\n/u)
  const start = lines.findIndex((l) => l.trim().toLowerCase() === '## ' + name.toLowerCase())
  if (start < 0) return undefined
  const rest = lines.slice(start + 1)
  const end = rest.findIndex((l) => /^##?\s/u.test(l))
  return (end < 0 ? rest : rest.slice(0, end)).join('\n').trim()
}

function requirement(line) {
  const match = /^-\s+(~~)?\*\*(A\d+)\*\*(.*)$/u.exec(line.trim())
  if (!match) return undefined
  const [, dropped, id, rest] = match
  const parts = rest.split(' · ').map((p) => p.trim())
  const source = parts
    .find((p) => p.startsWith('Quelle:'))
    ?.slice(7)
    .trim()
  return {
    id,
    dropped: dropped !== undefined,
    priority: PRIORITIES.find((p) => parts.includes(p)),
    sourced: source !== undefined && !EMPTY.test(source)
  }
}

function gate(line) {
  const cells = line.split('|').map((c) => c.trim())
  if (!/^G\d+$/u.test(cells[1] ?? '')) return undefined
  const [, id, date, verdict, who, evidence = ''] = cells
  return { id, date, verdict, who, evidence }
}

/** @param {string} text */
export function readPlan(text) {
  const rows = (section(text, 'Gates') ?? '').split('\n').map(gate).filter(Boolean)
  return {
    title: /^#\s+(.+)$/mu.exec(text)?.[1]?.trim() ?? '',
    missing: ['Problem', 'Hypothese', 'Ziel'].filter((name) => EMPTY.test(section(text, name) ?? '')),
    requirements: (section(text, 'Anforderungen') ?? '').split('\n').map(requirement).filter(Boolean),
    // Ein wiederholtes Gate bekommt eine neue Zeile. Die letzte zählt.
    gates: [...new Map(rows.map((row) => [row.id, row])).values()],
    outcome: !EMPTY.test(section(text, 'Wirkung') ?? '')
  }
}

function criteriaOf(body) {
  const found = []
  for (const line of body.split(/\r?\n/u)) {
    const box = /^\s*[-*]\s+\[([ xX])\]\s+(.+)$/u.exec(line)
    if (box) found.push({ text: box[2].trim(), done: box[1] !== ' ', evidence: 0 })
    else if (/^\s+-\s+Beleg:\s*\S/u.test(line) && found.length) found.at(-1).evidence++
  }
  return found
}

function linkedPlans(body, file) {
  const line = /^\**Plan:\**\s*(.+)$/mu.exec(body)?.[1] ?? ''
  return [...line.matchAll(/\]\(([^)#\s]+)[^)]*\)/gu)].map((m) =>
    posix.normalize(posix.join(posix.dirname(file), m[1]))
  )
}

/** Nur was vor `## Comments` steht, gehört zum Ticket. */
export function readTicket(text, file) {
  const body = text.replace(/```[\s\S]*?```/gu, '').split(/^## Comments\s*$/mu)[0]
  const named = /^\*\*Anforderungen:\*\*\s*(.+)$/mu.exec(body)?.[1] ?? ''
  return {
    file,
    plans: linkedPlans(body, file),
    requirements: named.match(/\bA\d+\b/gu) ?? [],
    status: /^\**Status:\**\s*([\w-]+)/mu.exec(body)?.[1] ?? '',
    criteria: criteriaOf(body)
  }
}

const proven = (c) => c.done && c.evidence > 0

function requirementGaps(row) {
  if (row.dropped)
    return row.tickets.map((t) => ({ kind: 'gestrichen', where: t, text: `nennt die gestrichene ${row.id}` }))
  const gaps = []
  if (!row.sourced) gaps.push({ kind: 'quelle', where: row.id, text: 'hat keine Quelle' })
  if (!row.priority) gaps.push({ kind: 'rang', where: row.id, text: 'hat keinen Rang (muss, soll, kann)' })
  if (row.priority !== 'kann' && row.priority !== 'soll' && !row.tickets.length)
    gaps.push({ kind: 'ticket', where: row.id, text: 'hat kein Ticket' })
  return gaps
}

function ticketGaps(ticket, known) {
  const gaps = []
  for (const id of ticket.requirements)
    if (!known.has(id))
      gaps.push({ kind: 'unbekannt', where: ticket.file, text: `nennt ${id}, die der Plan nicht kennt` })
  if (known.size && !ticket.requirements.length)
    gaps.push({ kind: 'ohneBezug', where: ticket.file, text: 'nennt keine Anforderung' })
  if (!ticket.criteria.length) gaps.push({ kind: 'kriterien', where: ticket.file, text: 'hat keine Abnahmekriterien' })
  const closed = ticket.status === 'resolved'
  for (const c of ticket.criteria)
    if (!proven(c) && (c.done || closed))
      gaps.push({ kind: 'beleg', where: ticket.file, text: `ohne Beleg: ${c.text}` })
  return gaps
}

function gateGaps(gates) {
  return gates
    .filter((g) => EMPTY.test(g.evidence))
    .map((g) => ({
      kind: 'gate',
      where: g.id,
      text: g.verdict === 'übersprungen' ? 'übersprungen ohne Grund' : 'ohne Beleg'
    }))
}

/** Verbindet Plan und Tickets. `tickets` darf fremde enthalten; es zählen nur die mit Link auf den Plan. */
export function trace(plan, planFile, tickets) {
  const own = tickets.filter((t) => t.plans.includes(planFile) && !['wontfix', 'archived'].includes(t.status))
  const rows = plan.requirements.map((r) => {
    const linked = own.filter((t) => t.requirements.includes(r.id))
    const criteria = linked.flatMap((t) => t.criteria)
    return {
      ...r,
      tickets: linked.map((t) => t.file),
      criteria: criteria.length,
      proven: criteria.filter(proven).length
    }
  })
  const active = rows.filter((r) => !r.dropped)
  const criteria = own.flatMap((t) => t.criteria)
  const known = new Set(rows.map((r) => r.id))
  const absent = plan.missing.map((name) => ({ kind: 'abschnitt', where: 'Plan', text: `${name} fehlt` }))
  if (!rows.length) absent.push({ kind: 'abschnitt', where: 'Plan', text: 'Anforderungen fehlen' })
  return {
    title: plan.title,
    requirements: rows,
    gates: plan.gates,
    outcome: plan.outcome,
    coverage: {
      requirements: { total: active.length, withTicket: active.filter((r) => r.tickets.length).length },
      criteria: { total: criteria.length, proven: criteria.filter(proven).length }
    },
    gaps: [
      ...absent,
      ...rows.flatMap(requirementGaps),
      ...own.flatMap((t) => ticketGaps(t, known)),
      ...gateGaps(plan.gates)
    ]
  }
}

/** Die Ausgabe für das Terminal, als Markdown lesbar. */
export function report(result) {
  const { requirements, gates, coverage, gaps } = result
  const short = (file) =>
    file
      .replace(/^\.scratch\//u, '')
      .replace('/issues/', '/')
      .replace(/\.md$/u, '')
  return [
    `# Spur: ${result.title}`,
    '',
    '| Anforderung | Rang | Tickets | Kriterien belegt |',
    '| --- | --- | --- | --- |',
    ...requirements.map(
      (r) =>
        `| ${r.id}${r.dropped ? ' (gestrichen)' : ''} | ${r.priority ?? '?'} | ${r.tickets.map(short).join(', ') || 'keins'} | ${r.proven} von ${r.criteria} |`
    ),
    '',
    `Anforderungen mit Ticket: ${coverage.requirements.withTicket} von ${coverage.requirements.total}`,
    `Kriterien mit Beleg: ${coverage.criteria.proven} von ${coverage.criteria.total}`,
    `Gates: ${gates.map((g) => `${g.id} ${g.verdict}`).join(', ') || 'keine eingetragen'}`,
    `Wirkung: ${result.outcome ? 'eingetragen' : 'offen'}`,
    '',
    gaps.length ? `## ${gaps.length} Lücken` : 'Keine Lücke.',
    ...(gaps.length
      ? ['', ...gaps.map((g) => `- ${g.where.startsWith('.scratch/') ? short(g.where) : g.where}: ${g.text}`)]
      : []),
    ''
  ].join('\n')
}
