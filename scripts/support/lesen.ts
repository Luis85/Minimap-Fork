/**
 * Liest Rückmeldungen aus dem Kanal aller Worktrees, die FAQ und offene Issues. Schreibt nichts. Rückmeldungen liegen an
 * einem Ort je Projekt, damit eine Kennung nur einmal vorkommt.
 */
import { existsSync } from 'node:fs'
import { readFile, readdir, stat } from 'node:fs/promises'
import { join } from 'node:path'
import { oder, systemLauf, zeilen, type SystemLauf } from '../lib/system-lauf.ts'
import { antwortenAus, faqAus, meldungenAus, problemeAus, unlesbareIn, type SupportAngaben } from './meldungen.ts'

const FEEDBACK = '.scratch/support/koordination/feedback.md'
const FAQ = 'docs/faq.md'
const SEITE = 100

const text = (pfad: string): Promise<string> => readFile(pfad, 'utf8').catch(() => '')

/** Dieselbe Datei liegt in mehreren Worktrees; es gilt die zuletzt geänderte. */
async function neueste(worktrees: readonly string[], pfad: string): Promise<string> {
  const dateien = await Promise.all(
    worktrees.map(async (worktree) => {
      const datei = join(worktree, pfad)
      return { datei, zeit: (await oder(stat(datei)))?.mtimeMs ?? 0 }
    })
  )
  const [erste] = dateien.toSorted((a, b) => b.zeit - a.zeit)
  return erste && erste.zeit > 0 ? text(erste.datei) : ''
}

/** Antworten des Produktmanagements stehen im Kanal des Bereichs, an dem gerade gebaut wird. */
async function leitung(worktrees: readonly string[]): Promise<string> {
  const listen = await Promise.all(worktrees.map((worktree) => readdir(join(worktree, '.scratch')).catch(() => [])))
  const bereiche = [...new Set(listen.flat())]
  const texte = bereiche.map((bereich) => neueste(worktrees, `.scratch/${bereich}/koordination/projektleitung.md`))
  return (await Promise.all(texte)).join('\n')
}

interface RohIssue {
  number: number
  title: string
  created_at: string
  user: { type: string } | null
  pull_request?: unknown
}
/** Issues von Menschen; die Meldungen des Nachtlaufs gehören der Umsetzung, Pull Requests sind hier auch Issues. */
async function offeneIssues(lauf: SystemLauf): Promise<NonNullable<SupportAngaben['issues']>> {
  const issues: RohIssue[] = []
  for (let seite = 1; ; seite += 1) {
    const pfad = `repos/{owner}/{repo}/issues?state=open&per_page=${SEITE}&page=${seite}`
    const teil = JSON.parse(await lauf('gh', ['api', pfad])) as RohIssue[]
    issues.push(...teil)
    if (teil.length < SEITE) break
  }
  return issues
    .filter((issue) => !issue.pull_request && issue.user?.type !== 'Bot')
    .map(({ number, title, created_at }) => ({ nummer: number, titel: title, seit: created_at.slice(0, 10) }))
}

/** Die Antworten der FAQ und welche ihrer Belege es nicht gibt. */
async function leseFaq(root: string): Promise<Pick<SupportAngaben, 'faq' | 'toteBelege'>> {
  const inhalt = await text(join(root, FAQ))
  if (!inhalt) return { toteBelege: [] }
  const faq = faqAus(inhalt)
  const fehlt = (beleg: string): boolean => !/^https?:/.test(beleg) && !existsSync(join(root, 'docs', beleg))
  return { faq, toteBelege: faq.flatMap(({ belege }) => belege).filter(fehlt) }
}

export async function leseSupport(jetzt: Date, root = '.', lauf: SystemLauf = systemLauf): Promise<SupportAngaben> {
  const liste = (await oder(lauf('git', ['worktree', 'list', '--porcelain']))) ?? ''
  const worktrees = zeilen(liste).flatMap((zeile) => (zeile.startsWith('worktree ') ? [zeile.slice(9)] : []))
  const orte = worktrees.length > 0 ? worktrees : [root]
  const [feedback, antworten, faq, issues] = await Promise.all([
    neueste(orte, FEEDBACK),
    leitung(orte),
    leseFaq(root),
    oder(offeneIssues(lauf))
  ])
  return {
    jetzt: jetzt.toISOString(),
    meldungen: meldungenAus(feedback),
    probleme: problemeAus(feedback),
    unlesbar: unlesbareIn(feedback),
    antworten: antwortenAus(antworten),
    ...faq,
    ...(issues && { issues })
  }
}
