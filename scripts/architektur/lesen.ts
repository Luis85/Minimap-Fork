/** Liest Architekturdokument, Berichte, ADRs und genannte Tickets aus dem Arbeitsordner. Schreibt nichts. */
import { readFile, readdir } from 'node:fs/promises'
import { join } from 'node:path'
import { oder, systemLauf, vorhanden, type SystemLauf } from '../lib/system-lauf.ts'
import { ticketAus } from '../lieferweg/weg.ts'
import { ticketDatei } from '../werkbank/lesen.ts'
import { werteAus } from './kennzahlen.ts'
import { abschnittAus, type ArchitekturAngaben } from './stand.ts'

const DOKUMENT = 'docs/architecture.md'
const BERICHTE = 'docs/review'
const ADRS = 'docs/adr'

async function juengsterBericht(root: string): Promise<ArchitekturAngaben['bericht']> {
  const namen = await readdir(join(root, BERICHTE)).catch(() => [])
  const berichte = namen.flatMap((name) => {
    const datum = /^architektur-soll-ist-(\d{4}-\d\d-\d\d)\.md$/.exec(name)?.[1]
    return datum === undefined ? [] : [{ pfad: `${BERICHTE}/${name}`, datum }]
  })
  const letzter = berichte.toSorted((a, b) => b.datum.localeCompare(a.datum))[0]
  if (!letzter) return null
  const text = await readFile(join(root, letzter.pfad), 'utf8')
  return { ...letzter, plan: /^## Verbesserungsplan\s*$/m.test(text), ...vorhanden({ werte: werteAus(text) }) }
}

/** Der Stand eines ADR steht in der Zeile mit dem Datum unter dem Titel. */
async function vorgeschlagene(root: string): Promise<string[]> {
  const namen = (await readdir(join(root, ADRS)).catch(() => [])).filter((name) => /^\d{4}-.*\.md$/.test(name))
  const treffer = await Promise.all(
    namen.map(async (name) => {
      const kopf = (await readFile(join(root, ADRS, name), 'utf8')).split(/\r?\n/).slice(1, 6)
      return kopf.some((zeile) => /^\d.* · Vorgeschlagen/.test(zeile)) ? [`${ADRS}/${name}`] : []
    })
  )
  return treffer.flat().toSorted()
}

/** `undefined`: Dokument oder Abschnitt „Zielarchitektur“ fehlt. */
export async function leseArchitektur(
  jetzt: Date,
  root = '.',
  lauf: SystemLauf = systemLauf
): Promise<ArchitekturAngaben | undefined> {
  const abschnitt = abschnittAus(await readFile(join(root, DOKUMENT), 'utf8').catch(() => ''))
  if (!abschnitt) return undefined
  const ids = [...new Set(abschnitt.ziele.flatMap(({ tickets }) => tickets))]
  const { commit } = abschnitt
  const [bericht, vorgeschlageneAdrs, dateien, seither] = await Promise.all([
    juengsterBericht(root),
    vorgeschlagene(root),
    Promise.all(ids.map(async (id) => ({ id, datei: await ticketDatei(root, id) }))),
    commit === undefined ? undefined : oder(lauf('git', ['-C', root, 'rev-list', '--count', `${commit}..HEAD`]))
  ])
  return {
    ...{ jetzt: jetzt.toISOString(), abschnitt, bericht, vorgeschlageneAdrs },
    ...vorhanden({ seither: seither === undefined ? undefined : Number(seither) }),
    tickets: new Map(dateien.flatMap(({ id, datei }) => (datei ? [[id, ticketAus(datei.pfad, datei.text)]] : [])))
  }
}
