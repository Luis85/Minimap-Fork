/**
 * `core` ist eine benannte Ausnahme von Q8 (erweiterungen/19, Kriterium 7): Kern-Erweiterungen bekommen neben der
 * API v1 Teile des Kerns, die die API nicht deckt (Q21: PTY, Provider-Port, rohes Git, Fenster des Kerns). Damit das
 * nicht unbemerkt wächst, hält `ALLOWED` je Kern-Erweiterung fest, welche Glieder sie nutzen darf, jedes mit Grund.
 *
 * Gelesen wird je Haupt-Teil (`src/main/ipc/plugins/<id>/index.ts`) die Schnittstelle, die er als Teile des Kerns
 * erklärt (`parts: <Name>`): ihre Glieder, und unter `ports` je Port (`ports.<port>`). Mehr als sie erklärt, bekommt
 * er nicht (`switchMainPlugins` prüft die Typen). Ein neues Glied gibt es nur mit Eintrag und Grund hier; 30, 31, 32
 * und 36 pflegen ihre Einträge, 38 hebt Glieder in die API und baut Einträge ab.
 */
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import ts from 'typescript'
import { describe, expect, it } from 'vitest'

interface Allowed {
  readonly member: string
  readonly reason: string
}

const ALLOWED: { readonly [id: string]: readonly Allowed[] } = {
  'system-monitor': [
    { member: 'ports.processMetrics', reason: 'Messwerte der Prozesse der App; die API v1 kennt keine Prozesse.' },
    { member: 'ports.systemProcesses', reason: 'Prozesse des Systems; außerhalb der Gurte von Q6.' },
    { member: 'terminals', reason: 'Prozessbäume der PTYs; PTY schließt Q21 aus.' },
    { member: 'registry', reason: 'Fenster und Seiten des Kerns fokussieren; die API v1 kennt keine Fenster.' },
    { member: 'scopes', reason: 'Bereich je Verbindung (`scopeOf`) für Abos der Seite; Router-Innenleben.' },
    { member: 'log', reason: 'Protokoll der App mit Fehlerobjekt; `api.logger` nimmt nur Text.' }
  ],
  canvas: [
    { member: 'files', reason: 'Dateien des Ordners mit Wächter und Bildern; `api.files` liest nur Text.' },
    { member: 'images', reason: 'Bild-Ressourcen der Seite (`image-resources`); die API v1 hat keine.' },
    { member: 'registry', reason: 'Ordner einer Verbindung (`environmentOf`); die API v1 kennt keine Fenster.' },
    { member: 'scopes', reason: 'Bereich je Verbindung (`scopeOf`) für die Wächter je Fenster.' },
    { member: 'log', reason: 'Protokoll der App mit Fehlerobjekt; `api.logger` nimmt nur Text.' }
  ],
  worktrees: [
    { member: 'worktrees', reason: 'Worktrees des Kerns anlegen und entfernen; rohes Git schließt Q21 aus.' },
    { member: 'registry', reason: 'Ordner der Fenster, deren Worktrees sie zeigt; die API v1 kennt keine Fenster.' },
    { member: 'system', reason: 'Shell des Systems (Ordner öffnen); außerhalb der Gurte von Q6.' },
    { member: 'worktreeHeld', reason: 'Was einen Worktree hält (Sessions, Vorbereitung); Innenleben des Kerns.' }
  ],
  inbox: [
    {
      member: 'ports.systemNotice',
      reason: 'Hinweis des Systems; die API v1 hat keine Hinweise außerhalb des Fensters.'
    },
    { member: 'ports.inboxHost', reason: 'Prozess der Zustellung im Hintergrund; außerhalb der Gurte von Q6.' },
    {
      member: 'ports.inboxJournal',
      reason: 'Journal der Inbox auf der Platte; die API v1 schreibt keine Dateien der App.'
    },
    { member: 'ports.autopilotQuestions', reason: 'Fragen des Autopiloten; Innenleben des Workflows.' },
    { member: 'policy', reason: 'Regeln der Anbieter je Ordner; Provider-Port schließt Q21 aus.' },
    { member: 'appData', reason: 'Gespeicherter Zustand der App; die API v1 hat nur eigene Einstellungen.' },
    { member: 'appFiles', reason: 'Dateien der App (Journale); die API v1 schreibt keine Dateien der App.' },
    { member: 'files', reason: 'Dateien des Ordners mit Wächter; `api.files` liest nur Text.' },
    { member: 'gitFiles', reason: 'Dateien aus Git lesen; rohes Git schließt Q21 aus.' },
    { member: 'gitCli', reason: 'Git-Befehle; rohes Git schließt Q21 aus.' },
    { member: 'watcher', reason: 'Dateiwächter des Kerns; `api.files.poll` reicht für Journale nicht.' },
    { member: 'log', reason: 'Protokoll der App mit Fehlerobjekt; `api.logger` nimmt nur Text.' },
    { member: 'agentProvider', reason: 'Turns der Agenten; Provider-Port schließt Q21 aus.' },
    { member: 'providers', reason: 'Instanzen der Anbieter; Provider-Port schließt Q21 aus.' },
    { member: 'platform', reason: 'Plattform der App für Pfade; Innenleben des Kerns.' },
    { member: 'terminals', reason: 'Leasing und Anhängen von PTYs; PTY schließt Q21 aus.' },
    { member: 'studioTool', reason: 'Token des Studio-Werkzeugs vor dem Fortsetzen; Innenleben des Kerns.' },
    { member: 'list', reason: 'Sessions mit Verlauf; die API v1 liest Sessions nur als Liste.' },
    { member: 'registry', reason: 'Fenster und Aufmerksamkeit je Ordner; die API v1 kennt keine Fenster.' },
    { member: 'scopes', reason: 'Bereich je Verbindung (`scopeOf`) für Abos der Seite.' },
    { member: 'tray', reason: 'Der eine Tray der App (ADR 0025); die API v1 hat keinen Tray.' }
  ]
}

/** Die Glieder einer Schnittstelle; unter `ports` je Port, auch über eine Schnittstelle derselben Datei. */
function membersOf(declaration: ts.InterfaceDeclaration, interfaces: ReadonlyMap<string, ts.InterfaceDeclaration>) {
  const nameOf = (member: ts.TypeElement) => (member.name && ts.isIdentifier(member.name) ? member.name.text : '')
  const nested = (type: ts.TypeNode | undefined): readonly ts.TypeElement[] => {
    if (type && ts.isTypeLiteralNode(type)) return type.members
    if (type && ts.isTypeReferenceNode(type) && ts.isIdentifier(type.typeName))
      return interfaces.get(type.typeName.text)?.members ?? []
    return []
  }
  return declaration.members.flatMap((member) => {
    const name = nameOf(member)
    if (name !== 'ports' || !ts.isPropertySignature(member)) return [name]
    return nested(member.type).map((port) => `ports.${nameOf(port)}`)
  })
}

/** Die Glieder von `core`, die der Haupt-Teil in `source` erklärt: die Schnittstelle hinter `parts: <Name>`. */
function coreMembers(source: string): readonly string[] {
  const file = ts.createSourceFile('index.ts', source, ts.ScriptTarget.Latest, true)
  const interfaces = new Map(
    file.statements.filter(ts.isInterfaceDeclaration).map((declaration) => [declaration.name.text, declaration])
  )
  const used = [...source.matchAll(/\b_?parts:\s*(\w+)/g)].map(([, name]) => name ?? '')
  return [
    ...new Set(
      used.flatMap((name) => {
        const declaration = interfaces.get(name)
        return declaration ? membersOf(declaration, interfaces) : []
      })
    )
  ]
}

/** Was in `members` nicht erlaubt ist, und was erlaubt, aber nicht genutzt ist. */
function check(id: string, members: readonly string[]) {
  const allowed = ALLOWED[id] ?? []
  return {
    forbidden: members.filter((member) => !allowed.some((one) => one.member === member)),
    unused: allowed.filter((one) => !members.includes(one.member)).map(({ member }) => member)
  }
}

const ids = Object.keys(ALLOWED)
const read = (id: string) => readFileSync(resolve(`src/main/ipc/plugins/${id}/index.ts`), 'utf8')

describe('Glieder von core je Kern-Erweiterung (erweiterungen/19)', () => {
  it.each(ids)('%s nutzt nur erlaubte Glieder, und jedes erlaubte wird genutzt', (id) => {
    const members = coreMembers(read(id))
    expect(members.length).toBeGreaterThan(0)
    expect(check(id, members)).toEqual({ forbidden: [], unused: [] })
  })

  it('jeder Eintrag hat einen Grund', () => {
    const empty = Object.entries(ALLOWED).flatMap(([id, list]) =>
      list.filter(({ reason }) => reason.trim().length < 10).map(({ member }) => `${id}:${member}`)
    )
    expect(empty).toEqual([])
  })

  it('ein Glied, das nicht erlaubt ist, lässt die Prüfung scheitern (Probe)', () => {
    const probe = `
      interface ProbeParts { ports: { processMetrics: unknown; pty: unknown }; registry: unknown; shell: unknown }
      export const probe = defineMainPlugin(plugin, { routes: (router, parts: ProbeParts) => ({}) })
    `
    expect(check('system-monitor', coreMembers(probe)).forbidden).toEqual(['ports.pty', 'shell'])
  })

  it('jede Kern-Erweiterung mit Haupt-Teil steht in der Liste', () => {
    const listed = readFileSync(resolve('src/main/ipc/plugins/index.ts'), 'utf8')
    const parts = [...listed.matchAll(/\w+Main \} from '\.\/([a-z-]+)'/g)].map(([, id]) => id)
    expect(parts.sort()).toEqual([...ids].sort())
  })
})
