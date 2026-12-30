/**
 * Kennzahlen zur Struktur aus dem Bericht von `fallow health`: Gesamtnote, häufig geänderte komplexe Dateien und Dateien
 * verschiedener Ordner, die sich gemeinsam ändern. Sie informieren und sperren nichts. Reine Regeln, ohne Prozess und
 * Dateien.
 */
import * as v from 'valibot'

const HOECHSTENS = 5
const zahl = v.number()

/** Nur die Felder des Berichts, die hier zählen. */
const berichtSchema = v.object({
  version: v.string(),
  health_score: v.object({ score: zahl, grade: v.string() }),
  vital_signs: v.object({
    duplication_pct: zahl,
    circular_dep_count: zahl,
    functions_over_60_loc_per_k: zahl,
    coupling_high_pct: zahl
  }),
  hotspots: v.array(v.object({ path: v.string(), score: zahl, commits: zahl })),
  hotspot_summary: v.object({ since: v.string(), shallow_clone: v.boolean() }),
  change_coupling: v.object({
    since: v.string(),
    pairs: v.array(v.object({ path_a: v.string(), path_b: v.string(), shared_revisions: zahl, degree: zahl }))
  })
})

/** Was ein Bericht festhält, damit der nächste vergleichen kann. */
const werteSchema = v.object({
  commit: v.string(),
  fallow: v.string(),
  note: zahl,
  langeFunktionen: zahl,
  starkGekoppelt: zahl,
  gemeinsam: zahl,
  duplikate: zahl,
  zyklen: zahl
})
export type Werte = v.InferOutput<typeof werteSchema>
export interface Kennzahlen {
  werte: Werte
  stufe: string
  hotspots: { pfad: string; commits: number }[]
  gemeinsam: { a: string; b: string; commits: number; anteil: number }[]
  zeitraum: { hotspots: string; gemeinsam: string }
  /** Ohne ganze Historie sind Hotspots und gemeinsame Änderungen zu klein. */
  flacherKlon: boolean
}

const MARKE = 'kennzahlen: '
export const merkzeile = (werte: Werte): string => `<!-- ${MARKE}${JSON.stringify(werte)} -->`

/** `undefined`: Der Bericht hält keine Kennzahlen fest, oder sie sind nicht lesbar. */
export function werteAus(bericht: string): Werte | undefined {
  const roh = new RegExp(`<!-- ${MARKE}(\\{.*\\}) -->`).exec(bericht)?.[1]
  const gelesen = v.safeParse(v.pipe(v.string(), v.parseJson(), werteSchema), roh)
  return gelesen.success ? gelesen.output : undefined
}

/** fallow nennt den Zeitraum englisch, etwa „6 months“. */
const deutsch = (zeitraum: string): string => zeitraum.replace(/ months?$/, ' Monate')
const ordner = (pfad: string): string => pfad.split('/').slice(0, 3).join('/')
/** Texte gibt es je Sprache einmal; ihre Kataloge ändern sich immer zusammen. */
const zaehlt = (pfad: string): boolean => pfad.startsWith('src/') && !pfad.startsWith('src/shared/i18n/')

/** `undefined`: Der Bericht hat eine andere Form, etwa nach einem Wechsel der Fassung von fallow. */
export function kennzahlenAus(json: string, commit: string): Kennzahlen | undefined {
  const gelesen = v.safeParse(v.pipe(v.string(), v.parseJson(), berichtSchema), json)
  if (!gelesen.success) return undefined
  const { version, health_score, vital_signs, hotspots, hotspot_summary, change_coupling } = gelesen.output
  const paare = change_coupling.pairs
    .filter(({ path_a: a, path_b: b }) => zaehlt(a) && zaehlt(b) && ordner(a) !== ordner(b))
    .toSorted((x, y) => y.shared_revisions - x.shared_revisions || x.path_a.localeCompare(y.path_a))
  return {
    werte: {
      ...{ commit, fallow: version, note: health_score.score, gemeinsam: paare.length },
      langeFunktionen: vital_signs.functions_over_60_loc_per_k,
      starkGekoppelt: vital_signs.coupling_high_pct,
      duplikate: vital_signs.duplication_pct,
      zyklen: vital_signs.circular_dep_count
    },
    stufe: health_score.grade,
    hotspots: hotspots
      .filter(({ path }) => zaehlt(path))
      .toSorted((x, y) => y.score - x.score)
      .slice(0, HOECHSTENS)
      .map(({ path, commits }) => ({ pfad: path, commits })),
    gemeinsam: paare
      .slice(0, HOECHSTENS)
      .map(({ path_a: a, path_b: b, shared_revisions: commits, degree: anteil }) => ({ a, b, commits, anteil })),
    zeitraum: { hotspots: deutsch(hotspot_summary.since), gemeinsam: deutsch(change_coupling.since) },
    flacherKlon: hotspot_summary.shallow_clone
  }
}

const ZEILEN: [keyof Omit<Werte, 'commit' | 'fallow'>, string][] = [
  ['note', 'Gesamtnote von 100 (höher ist besser)'],
  ['langeFunktionen', 'Funktionen über 60 Zeilen je 1000'],
  ['starkGekoppelt', 'Dateien mit starker Kopplung in %'],
  ['gemeinsam', 'Dateipaare verschiedener Ordner, die sich gemeinsam ändern'],
  ['duplikate', 'Duplikate in %'],
  ['zyklen', 'Import-Zyklen']
]
const text = (wert: number): string => String(wert).replace('.', ',')

/** Bereit zum Einfügen in den Bericht der Konformitätsprüfung, samt der Zeile für den nächsten Vergleich. */
export function kennzahlenAlsMarkdown(jetzt: Kennzahlen, vorher: Werte | undefined): string {
  const { werte, stufe, hotspots, gemeinsam, zeitraum, flacherKlon } = jetzt
  const hinweise = [
    ...(vorher ? [] : ['Der letzte Bericht hält keine Kennzahlen fest; das ist der erste Stand.']),
    ...(vorher && vorher.fallow !== werte.fallow
      ? [`Gemessen mit fallow ${werte.fallow}, vorher ${vorher.fallow}: Die Werte sind nur bedingt vergleichbar.`]
      : []),
    ...(flacherKlon ? ['Der Klon hat nicht die ganze Historie: Hotspots und gemeinsame Änderungen sind zu klein.'] : [])
  ]
  return [
    '## Kennzahlen',
    `Commit \`${werte.commit.slice(0, 10)}\`, Stufe ${stufe}. Sie informieren und sperren nichts.`,
    ...hinweise,
    [
      `| Kennzahl | Jetzt | ${vorher ? `Auf \`${vorher.commit.slice(0, 10)}\`` : 'Vorher'} |`,
      '| --- | --- | --- |',
      ...ZEILEN.map(([feld, name]) => `| ${name} | ${text(werte[feld])} | ${vorher ? text(vorher[feld]) : '–'} |`)
    ].join('\n'),
    `**Komplex und oft geändert** (${zeitraum.hotspots}):\n\n${hotspots.map(({ pfad, commits }) => `- \`${pfad}\`: ${commits} Commits`).join('\n')}`,
    `**Ändern sich gemeinsam** (${zeitraum.gemeinsam}):\n\n${gemeinsam.map(({ a, b, commits, anteil }) => `- \`${a}\` und \`${b}\`: ${commits} Commits, ${Math.round(anteil * 100)} %`).join('\n')}`,
    merkzeile(werte)
  ].join('\n\n')
}
