/** Der Leitstand als Text für das Terminal, in derselben Reihenfolge wie die Seite. */
import { TEXT } from './beschriftung.ts'
import { quotaLines } from './kontingent-seite.ts'
import { type BriefItem, briefOf } from './kurzfassung-sicht.ts'
import type { Process } from './prozess.ts'
import { processLines, viewOf } from './prozess-saetze.ts'
import type { Overview } from './rechnen.ts'
import { partState } from './schaubild-seite.ts'

const line = (value: string | null | undefined): string => (value ?? '').replace(/\s+/gu, ' ').trim()
const sentences = (...parts: (string | undefined)[]): string => parts.filter(Boolean).join(' ')

export function toText(state: Overview, process?: Process): string {
  const { page, text } = TEXT
  const { summary, progress: p } = state
  const view = process && viewOf(process)
  const said = briefOf(state, view, page)
  const itemLine = ({ text: what, note }: BriefItem): string => line(note ? `${what}: ${note}` : what)
  // Die Fragen stehen darunter mit Wortlaut und Empfehlung; hier fehlen nur die Tickets.
  const others = said.you.filter(({ question, target }) => !question && target !== 'entscheidungen')
  const rows = <T>(items: readonly T[], empty: string, write: (item: T) => string): string[] =>
    items.length ? items.map((one) => `- ${write(one)}`) : [empty]
  const section = (title: string, body: string[]): string[] => (body.length ? ['', `## ${title}`, ...body] : [])
  const stages = state.counts.map(({ stage, count }) => `${count} ${stage}`).join(' · ')
  const figures = p.strands.flatMap(({ title, metrics: m }) => {
    const parts = [
      m?.ready == null ? '' : text.ready(m.ready),
      m?.yours ? text.yours(m.yours) : '',
      m?.criteria?.total ? text.criteria(m.criteria.done, m.criteria.total) : ''
    ].filter(Boolean)
    return parts.length ? [text.figures(line(title), parts)] : []
  })
  return [
    `# ${line(state.title)}`,
    `${said.status}. ${line(summary.headline)}`,
    ...(p.total ? [text.progress(p.total, p.built, p.proven, p.delivered)] : []),
    ...figures,
    ...(state.pace ? [text.pace(page.pace[state.pace])] : []),
    ...section(page.where, rows(said.where, page.whereNone, itemLine)),
    ...section(page.stuck, rows(said.stuck, page.nowhere, itemLine)),
    ...section(text.waiting, [
      ...rows(said.questions, others.length ? page.noDecisions : text.nothing, (q) =>
        sentences(
          `${line(q.text)} [${q.id}]`,
          q.recommendation ? `${page.recommendation} ${line(q.recommendation)}` : '',
          q.blocks ? page.blocks(line(q.blocks)) : ''
        )
      ),
      ...others.map((one) => `- ${itemLine(one)}`)
    ]),
    ...(view ? ['', ...processLines(view)] : []),
    ...section(
      line(state.architecture?.title || page.architecture.title),
      (state.architecture?.layers ?? []).flatMap((layer) => [
        `${line(layer.title)}:`,
        ...layer.parts.map((one) => `- ${line(one.title)}: ${partState(one, page.architecture)}`)
      ])
    ),
    ...section(page.quota.title, quotaLines(state.quota)),
    ...section(
      page.cut,
      state.cuts.map(
        ({ milestone, commit, state: said }) =>
          `- ${[line(milestone), line(said)].filter(Boolean).join(': ')} (${commit ? page.cutCommit(commit) : page.cutOpen})`
      )
    ),
    ...section(text.packageList, [
      text.packages(state.packages.length, stages),
      ...rows(state.packages, text.noPackages, (one) =>
        sentences(
          `${line(one.title ?? one.id)}: ${one.stage}${one.hold ? '.' : ''}`,
          one.hold && page.hold(line(one.hold))
        )
      )
    ]),
    ...section(
      page.departments,
      rows(
        state.departments,
        text.noDepartments,
        (one) => `${line(one.title)}: ${line(one.problem ?? [one.state, one.doing].filter(Boolean).join(', '))}`
      )
    ),
    ...section(
      page.warnings,
      state.warnings.map((one) => `- ${line(one)}`)
    )
  ].join('\n')
}
