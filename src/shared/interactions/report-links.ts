/**
 * Worauf ein Bericht (remote-control/143) oder eine Nachricht im Chat (275) verweisen kann: ein Pull Request als `#372` oder
 * mit seiner Adresse bei GitHub, ein Ticket als `remote-control/143`, mit seinem Pfad unter `.scratch/` oder als
 * „Ticket 143“. Ob es das Ziel gibt, prüft, wer den Verweis öffnet.
 */
import type { ReportFrame } from './quick/report'

const TOKEN =
  /(?<![\w./#-])(?:#(?<pull>\d{1,7})|(?<repository>https:\/\/github\.com\/[\w.-]+\/[\w.-]+)\/pull\/(?<far>\d{1,7})(?![#?]\w)|[Tt]icket (?<loose>\d{1,5})|(?<path>\.scratch\/(?<folder>[a-z0-9][a-z0-9-]*)\/issues\/(?<nn>\d{1,5})-[\w.-]*\w\.md)|(?<area>[a-z][a-z0-9-]*)\/(?<number>\d{1,5}))(?![\w/-])/g

/** `repository`: die Adresse des Repositorys, in dem der Pull Request liegt. Ohne `area` nennt der Text keinen Bereich. */
export type ReportLink = { pull: number; repository?: string } | { area?: string; number: string }

/** Ein Stück Text; `link` nur an einer Stelle, die ein Verweis sein kann. */
interface TextPart {
  text: string
  link?: ReportLink
}

export function linkParts(text: string): TextPart[] {
  const parts: TextPart[] = []
  let end = 0
  for (const found of text.matchAll(TOKEN)) {
    const { pull, repository, far, loose, folder, nn, area = folder, number = nn } = found.groups ?? {}
    if (found.index > end) parts.push({ text: text.slice(end, found.index) })
    end = found.index + found[0].length
    if (pull !== undefined) parts.push({ text: found[0], link: { pull: Number(pull) } })
    else if (repository !== undefined && far !== undefined)
      parts.push({ text: found[0], link: { pull: Number(far), repository } })
    else if (loose !== undefined) parts.push({ text: found[0], link: { number: loose } })
    else if (area !== undefined && number !== undefined) parts.push({ text: found[0], link: { area, number } })
  }
  if (end < text.length) parts.push({ text: text.slice(end) })
  return parts
}

/** Alles, was im Bericht zu lesen steht. */
function textsOf({ summary, tables = [], findings, checks = [], ticket }: ReportFrame): string[] {
  const cells = tables.flatMap(({ rows }) => rows.flatMap((row) => row.cells))
  return [
    summary,
    ticket,
    ...cells.filter((cell) => typeof cell === 'string'),
    ...findings.flatMap(({ text, impact, uncertainty, next, source }) => [text, impact, uncertainty, next, source]),
    ...checks.flatMap(({ requirement, test }) => [requirement, test])
  ].filter((text) => text !== undefined)
}

/** Jede Stelle dieser Texte, die ein Verweis sein kann, einmal. */
export function linksOfTexts(texts: readonly string[]): Map<string, ReportLink> {
  const parts = texts.flatMap(linkParts)
  return new Map(parts.flatMap(({ text, link }) => (link ? [[text, link] as const] : [])))
}

export const linksIn = (report: ReportFrame): Map<string, ReportLink> => linksOfTexts(textsOf(report))
