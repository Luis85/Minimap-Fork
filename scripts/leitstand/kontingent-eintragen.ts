/** Trägt Messungen und Kosten nach `lauf.json` ein und sagt, was daraus folgt. Geändert wird das rohe JSON. */
import { TEXT } from './beschriftung.ts'
import type { RunFile } from './dateien.ts'
import { addToQuota, type Cost } from './kontingent.ts'
import { type QuotaReading, sessionKey } from './kontingent-lesen.ts'
import { costsByDepartment, weekLimitOf } from './kontingent-sicht.ts'
import { quotaTexts } from './kontingent-text.ts'
import { quotaForecast } from './prognose.ts'
import type { Department } from './schema.ts'
import { usd } from './zahlen.ts'

/** Die Kennung am Ende der Adresse einer Sitzung; `get_session` nennt dieselbe. */
const idIn = (session: string): string =>
  session
    .split(/[?#]/u, 1)
    .flatMap((path) => path.split('/'))
    .findLast(Boolean) ?? ''

/** Welchem Fachbereich eine Sitzung gehört, nach allem, was die Laufdateien nennen. */
function ownersIn({ run }: RunFile, departments: readonly Department[]): Map<string, string> {
  const own = departments.map((one) => ({ id: one.id, session: one.problem === undefined ? one.session : undefined }))
  return new Map(
    [...run.departments, ...own].flatMap(({ id, session }) =>
      session ? [[sessionKey(idIn(session)), id] as const] : []
    )
  )
}

/** Wer die Sitzung heute nennt, sonst wer sie beim letzten Mal nannte: Ein Fachbereich beginnt auch einmal eine neue. */
function owned(costs: readonly Cost[], before: readonly Cost[], owners: ReadonlyMap<string, string>): Cost[] {
  const known = new Map(
    before.flatMap(({ session, department }) => (department ? [[session, department] as const] : []))
  )
  return costs.map((cost) => {
    const department = owners.get(cost.session) ?? cost.department ?? known.get(cost.session)
    return { ...cost, ...(department && { department }) }
  })
}

function costLines(costs: readonly Cost[], departments: readonly Department[]): string[] {
  const sums = costsByDepartment(costs)
  const rest = sums.get('')
  const titles = new Map(departments.map(({ id, title }) => [id, title]))
  // In der Reihenfolge der Laufdatei, danach, wen sie nicht mehr nennt.
  const without = departments.filter(({ id }) => !sums.has(id)).map(({ title }) => title)
  const ids = [...new Set([...titles.keys(), ...[...sums.keys()].toSorted()])].filter((id) => id && sums.has(id))
  return [
    ...(ids.length
      ? [TEXT.quota.costs(ids.map((id) => `${titles.get(id) ?? id} ${usd(sums.get(id)?.usd ?? 0)}`))]
      : []),
    ...(costs.length && without.length ? [TEXT.quota.without(without)] : []),
    ...(rest ? [TEXT.quota.unowned(rest.sessions, usd(rest.usd))] : [])
  ]
}

export function enterQuota(
  file: RunFile,
  departments: readonly Department[],
  { measurements, costs, more }: QuotaReading,
  now: number
): string[] {
  const { run, raw } = file
  const before = run.quota?.costs ?? []
  const owners = ownersIn(file, departments)
  const quota = addToQuota(
    { version: 1, measurements: [], ...run.quota, costs: owned(before, before, owners) },
    { measurements, costs: owned(costs, before, owners) }
  )
  raw['quota'] = quota
  const replaced = quota.costs.length && run.cost
  if (replaced) delete raw['cost']
  return [
    TEXT.quota.read(measurements.length, costs.length),
    ...quotaForecast(quota, { now, built: [], weekLimit: weekLimitOf(run) }).map((state) => {
      const { title, figures, forecast, limit } = quotaTexts(state, now)
      return [`${title}: ${figures}`, forecast, limit].filter(Boolean).join(' ')
    }),
    ...costLines(quota.costs, departments),
    ...(replaced ? [TEXT.quota.replaced(usd(replaced.usd))] : []),
    ...more.map(TEXT.quota.more)
  ]
}
