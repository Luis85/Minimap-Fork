/**
 * Bestandslisten für fünf Regeln aus `docs/architecture.md` (architecture/167): Domäne ohne Vertrag, Routen ohne Uhr, wer
 * lauscht, wer Prozesse startet und wer Namen im Profil kennt. Verglichen wird genau: Eine neue Stelle scheitert und
 * eine Zeile ohne Stelle auch. Listen: `bestand-erlaubt.ts` und `bestand-domaene-mit-vertrag.ts`, Suche: `bestand.ts`.
 */
import { describe, expect, it } from 'vitest'

import { domainWithContract, listeners, processStarters, profileNames, routesWithClock, type Source } from './bestand'
import { DOMAIN_WITH_CONTRACT } from './bestand-domaene-mit-vertrag'
import { NO_SERVERS, PROFILE_NAMES, ROUTES_WITH_CLOCK, SERVERS } from './bestand-erlaubt'
import { sources } from './quellen'

/** `neu`: Die Stelle verletzt die Regel. `erledigt`: Es gibt sie nicht mehr, die Zeile geht heraus. */
const compare = (found: readonly string[], allowed: readonly string[]) => ({
  neu: found.filter((one) => !allowed.includes(one)),
  erledigt: allowed.filter((one, at) => !found.includes(one) || allowed.indexOf(one) !== at)
})

const listening = [...SERVERS, ...NO_SERVERS]
const RULES: Readonly<Record<string, readonly [(all: readonly Source[]) => readonly string[], readonly string[]]>> = {
  'Der Vertrag baut auf der Domäne auf, nicht umgekehrt': [domainWithContract, DOMAIN_WITH_CONTRACT],
  'Routen entscheiden nichts mit der Uhr': [routesWithClock, ROUTES_WITH_CLOCK.map(({ file }) => file)],
  'Nur bekannte Stellen lauschen': [listeners, listening.map(({ file, given }) => `${file} → ${given}`)],
  'Prozesse starten nur Adapter': [processStarters, []],
  'Namen im Profil stehen in Adaptern, im Port und an bekannten Stellen': [
    profileNames,
    PROFILE_NAMES.flatMap(({ file, names }) => names.map((name) => `${file} → ${name}`))
  ]
}

const at = (file: string, text: string): Source[] => [{ file, text }]
const ROUTE = 'src/main/ipc/routes/probe.ts'
const MAIN = 'src/main/probe/index.ts'
const APP = 'src/main/app/probe.ts'

describe('Bestandslisten der Architektur (architecture/167)', { timeout: 60_000 }, () => {
  it.each(Object.entries(RULES))('%s: Code und Liste stimmen genau überein', (_rule, [find, allowed]) => {
    expect(compare(find(sources), allowed)).toEqual({ neu: [], erledigt: [] })
  })

  it('eine neue Stelle, eine überholte und eine doppelte Zeile scheitern (Probe)', () => {
    expect(compare(['a', 'neu'], ['a', 'weg'])).toEqual({ neu: ['neu'], erledigt: ['weg'] })
    expect(compare(['a'], ['a', 'a'])).toEqual({ neu: [], erledigt: ['a'] })
  })

  it('jede Zeile hat einen Grund', () => {
    const all = [...ROUTES_WITH_CLOCK, ...listening, ...PROFILE_NAMES]
    expect(all.filter(({ reason }) => reason.trim().length < 20)).toEqual([])
  })

  it.each([
    ['import', "import { a } from '../contract/native'"],
    ['Typ', "import type { A } from '../contract'"],
    ['Export', "export * from '../contract/native'"],
    ['import() als Typ', "export type A = import('../contract/native').A"]
  ])('Domäne: %s aus dem Vertrag zählt (Probe)', (_form, text) => {
    expect(domainWithContract(at('src/shared/probe/a.ts', text))).toEqual(['src/shared/probe/a.ts'])
  })

  it('Domäne: Der Vertrag selbst, ein gleichnamiger Ordner und ein Kommentar zählen nicht (Probe)', () => {
    expect(domainWithContract(at('src/shared/contract/a.ts', "import { b } from './b'"))).toEqual([])
    expect(domainWithContract(at('src/shared/probe/a.ts', "import { b } from './contract/b'"))).toEqual([])
    expect(domainWithContract(at('src/shared/probe/a.ts', "// import { b } from '../contract/b'"))).toEqual([])
  })

  it.each([
    ['Vergleich', 'const live = permit.expires > Date.now()'],
    ['Ablauf', 'const expires = Date.now() + 3_000'],
    ['über einen Namen', 'const now = Date.now()\nif (now >= deadline) stop()'],
    ['über new Date()', 'const late = new Date().getTime() - start > 5'],
    ['performance', 'const late = (performance.now()) > end']
  ])('Uhr: %s zählt (Probe)', (_form, text) => {
    expect(routesWithClock(at(ROUTE, text))).toEqual([ROUTE])
  })

  it('Uhr: Ein Zeitstempel und eine weitergereichte Uhr zählen nicht (Probe)', () => {
    const text =
      'const at = Date.now()\npublish({ at, id, seen: Date.now() })\nstart({ now: Date.now })\ntake(Date.now())'
    expect(routesWithClock(at(ROUTE, text))).toEqual([])
    expect(routesWithClock(at(MAIN, 'const late = Date.now() > end'))).toEqual([])
  })

  it('Lauschen: Jeder Aufruf nennt Datei und Adresse (Probe)', () => {
    const text = `
      createServer(answer).listen(8080, '0.0.0.0', () => done())
      server.listen({ host: '::', port: 1, exclusive: true })
      server?.listen(80)`
    expect(listeners(at(MAIN, text))).toEqual([
      `${MAIN} → 80`,
      `${MAIN} → 8080, '0.0.0.0', …`,
      `${MAIN} → { host: '::', port: 1 }`
    ])
    expect(listeners(at(MAIN, '// server.listen(80)\nconst listen = 1'))).toEqual([])
  })

  it.each([
    ['node:child_process', "import { spawn } from 'node:child_process'"],
    ['child_process', "const { fork } = require('child_process')"],
    ['node:worker_threads', "const { Worker } = await import('node:worker_threads')"],
    ['utilityProcess', "import { utilityProcess as host } from 'electron'"],
    ['utilityProcess', "import * as electron from 'electron'\nelectron.utilityProcess.fork(path)"]
  ])('Prozesse: %s außerhalb der Adapter zählt (Probe)', (name, text) => {
    expect(processStarters(at(MAIN, text))).toEqual([`${MAIN} → ${name}`])
    expect(processStarters(at('src/main/adapters/probe/index.ts', text))).toEqual([])
  })

  it('Prozesse: Ein Kommentar und ein anderes Modul zählen nicht (Probe)', () => {
    expect(processStarters(at(MAIN, "// utilityProcess, node:child_process\nimport fs from 'node:fs'"))).toEqual([])
  })

  it.each([
    ['über appFiles', MAIN, "parts.appFiles.file('neu', 'x.json')", 'neu/x.json'],
    ['über den Ordner', MAIN, "join(userData, 'neu.json')", 'neu.json'],
    ['über Electron', APP, "path.join(app.getPath('userData'), 'neu')", 'neu'],
    ['über file im Zusammenbau', APP, "make(file('neu.sqlite'))", 'neu.sqlite'],
    ['Name aus dem Port', MAIN, "data.read('session-register.json')", 'session-register.json']
  ])('Profil: ein Name %s zählt (Probe)', (_form, file, text, name) => {
    expect(profileNames(at(file, text))).toEqual([`${file} → ${name}`])
  })

  it('Profil: Der Ordner selbst, andere Dateien, Adapter und der Port zählen nicht (Probe)', () => {
    expect(profileNames(at(MAIN, "appFiles.file()\nfile('a')\njoin(root, 'package.json')"))).toEqual([])
    expect(profileNames(at('src/main/adapters/probe/index.ts', "join(userData, 'neu.json')"))).toEqual([])
    expect(profileNames(at('src/main/ports/app-data.ts', "const a = 'settings.json'"))).toEqual([])
  })
})
