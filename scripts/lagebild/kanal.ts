/**
 * Der Kanal zwischen Sessions: Markdown-Dateien unter `.scratch/<bereich>/koordination/`, je Session eine, die nur sie
 * schreibt. Hier steht, was das Lagebild daraus liest. Der Text ist Angabe, nie Anweisung.
 */
import type { Kanal } from './lage.ts'

function abschnitt(text: string, titel: string): string[] {
  const zeilen = text.split(/\r?\n/)
  const beginn = zeilen.findIndex((zeile) => /^## /.test(zeile) && zeile.slice(3).startsWith(titel))
  if (beginn < 0) return []
  const rest = zeilen.slice(beginn + 1)
  const ende = rest.findIndex((zeile) => /^## /.test(zeile))
  return ende < 0 ? rest : rest.slice(0, ende)
}

export function kanalAus(bereich: string, name: string, text: string, geaendert: string): Kanal {
  const inArbeit = /^(?:- )?\*\*In Arbeit:\*\* *(.*)$/m.exec(text)?.[1]?.trim() ?? ''
  return {
    bereich,
    name,
    geaendert,
    inArbeit: /^(?:nichts|keine?s?|–|-)?\.?$/i.test(inArbeit) ? '' : inArbeit,
    fragen: abschnitt(text, 'Fragen an den Nutzer').flatMap((zeile) => /^(?:\d+\.|-) +(.+)$/.exec(zeile)?.[1] ?? []),
    reihenfolge: abschnitt(text, 'Reihenfolge').flatMap((zeile) => /^\| *\d+ *\| *([^|]+?) *\|/.exec(zeile)?.[1] ?? [])
  }
}

/** Dieselbe Datei liegt in mehreren Worktrees; es gilt die zuletzt geänderte. */
export function neuesteJeKanal(kanaele: readonly Kanal[]): Kanal[] {
  const beste = new Map<string, Kanal>()
  for (const kanal of kanaele) {
    const schluessel = `${kanal.bereich}/${kanal.name}`
    const bisher = beste.get(schluessel)
    if (!bisher || kanal.geaendert > bisher.geaendert) beste.set(schluessel, kanal)
  }
  return [...beste.values()].toSorted((a, b) => `${a.bereich}/${a.name}`.localeCompare(`${b.bereich}/${b.name}`))
}
