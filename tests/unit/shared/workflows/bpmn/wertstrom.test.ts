// Der Wertstrom (.minimap/workflows/wertstrom*.bpmn, docs/wertstrom.md): Bau der Workflows und die acht Szenarien aus
// docs/wertstrom/validierung.md, gespielt mit der echten Ablaufsteuerung.
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { parse } from 'yaml'
import { validateWorkflow } from '@src/shared/workflows/validation'
import { startWorkflow } from '@src/shared/workflows/engine'
import type { WorkflowDefinition } from '@src/shared/workflows/model'
import { next, ok, ref } from '../engine/graph.testutil'
import { definition, FILES, MAIN, outputsOf, PHASES, play, type Script } from './wertstrom.testutil'

const IDEA = { 'start.anliegen': 'Eine neue Idee' }
const phase = (...names: string[]) => names.map((name) => ({ phase: name, phaseGrund: 'nächste offene Phase' }))
const intake = (profil: string) => [{ gegenstand: '.scratch/demo/specs/x.md', profil }]
const PASS: Script = {
  'discovery/entscheid': [{ discoveryEntscheid: 'weiter' }],
  'loesung/entscheid': [{ loesungEntscheid: 'weiter' }],
  'verfeinerung/entscheid': [{ bereitEntscheid: 'bereit' }],
  'lieferung/entscheid': [{ lieferEntscheid: 'fertig' }],
  'release/entscheid': [{ releaseEntscheid: 'freigeben' }],
  'release/beobachten': [{ stoerung: false }],
  'wirkung/entscheid': [{ wirkung: 'erreicht', abgeschlossen: true }],
  'hotfix/entscheid': [{ hotfixWeg: 'beheben' }]
}
const text = (value: unknown) => (typeof value === 'string' ? value : '')
const calls = (steps: string[]) => steps.filter((s) => PHASES.includes(s))
const outgoing = (def: WorkflowDefinition, id: string) => def.flows.filter((f) => f.sourceId === id)

describe.each(FILES)('Workflow %s', (id) => {
  const def = definition(id)

  it('ist ein Entwurf ohne Befund der Modellprüfung', () => {
    expect(def.version).toBeUndefined()
    expect(validateWorkflow(def).findings).toEqual([])
  })

  it('nennt nur Skills, die es im Repo gibt, und beginnt keinen Auftrag mit einem Befehlszeichen', () => {
    for (const node of def.nodes.filter((n) => n.kind === 'prompt')) {
      const skill = text(node.settings?.['skill'])
      expect(existsSync(join('.claude', 'skills', skill, 'SKILL.md')), `${node.id}: ${skill}`).toBe(true)
      expect(text(node.settings?.['prompt'])).not.toMatch(/^[!/]/u)
    }
  })

  it('führt eine unklare Eingabe nie an einem Gate vorbei: Der Standardweg nach einer Wahl fragt noch einmal', () => {
    for (const gate of def.nodes.filter((n) => n.kind === 'exclusive')) {
      const flows = outgoing(def, gate.id)
      const fallback = flows.filter((f) => f.condition === undefined)
      if (flows.length > 1) expect(fallback, gate.id).toHaveLength(1)
      const asked = flows[0]?.condition?.split('.')[0]
      const source = def.nodes.find((n) => n.id === asked)
      const choice = source?.kind === 'human' && flows.length > 2
      if (choice) expect(fallback[0]?.targetId, gate.id).toBe(source.id)
    }
  })

  it('prüft parallel nur lesend und verlangt von jeder Prüfung einen Befund', () => {
    const forks = def.nodes.filter((n) => n.kind === 'parallel' && outgoing(def, n.id).length > 1)
    for (const target of forks.flatMap((n) => outgoing(def, n.id).map((f) => f.targetId))) {
      const node = def.nodes.find((n) => n.id === target)
      expect(node?.settings?.['rights'], target).toBe('read-only')
      expect(node && outputsOf(node).some((o) => o.required), target).toBe(true)
    }
  })

  it('verlangt zu jeder Entscheidung eines Menschen einen Grund und zeigt Gegenstand und Folge', () => {
    for (const node of def.nodes.filter((n) => n.kind === 'human')) {
      for (const key of ['artifact', 'prompt', 'impact']) expect(node.settings?.[key], `${node.id}.${key}`).toBeTruthy()
      const names = outputsOf(node).map((o) => o.name)
      if (outputsOf(node).some((o) => o.type === 'string'))
        expect(
          names.some((n) => n.endsWith('Grund')),
          node.id
        ).toBe(true)
    }
  })
})

describe('Hauptworkflow und Teilworkflows', () => {
  it('bindet jede Phase in fester Fassung, ohne auf Rückgabewerte zu bauen, und kehrt zur Wahl zurück', () => {
    // Nach einem Neustart der App fehlen die Rückgabewerte eines Aufrufs; eine Bedingung darauf bliebe blockiert.
    const def = definition(MAIN)
    const nodes = def.nodes.filter((n) => n.kind === 'call')
    expect(nodes.map((n) => n.id)).toEqual(PHASES)
    for (const node of nodes) {
      expect(node).toMatchObject({ calledWorkflowId: `${MAIN}-${node.id}`, calledVersion: '1.0.0' })
      expect(outputsOf(node)).toEqual([])
      expect(outgoing(def, node.id).map((f) => f.targetId)).toEqual(['wahl'])
      // Ohne eigene Frist endet ein Aufruf nach einer Minute.
      expect(node.settings?.['timeout']).toBe(35791)
    }
  })

  it('gibt aus jedem Teilworkflow eindeutige Feldnamen zurück', () => {
    for (const name of PHASES) {
      const names = definition(`${MAIN}-${name}`).nodes.flatMap((n) => outputsOf(n).map((o) => o.name))
      expect(new Set(names).size, name).toBe(names.length)
    }
  })

  it('startet jede Phase auch einzeln', () => {
    for (const name of PHASES) {
      const alone = play(`${MAIN}-${name}`, { 'start.gegenstand': 'x.md', 'start.profil': 'standard' }, PASS)
      expect(alone.status, name).toBe('completed')
    }
  })
})

const NEW_SKILLS = [
  'analyze-incident',
  'define-requirements',
  'evaluate-outcome',
  'frame-problem',
  'improve-value-stream',
  'intake-work',
  'map-user-journey',
  'monitor-release',
  'release-readiness',
  'review-plan',
  'review-quality-attributes',
  'run-value-stream',
  'slice-tickets',
  'technical-discovery',
  'trace-value'
]
const CONTRACT = [
  'Trigger',
  'Preconditions',
  'Required input',
  'Optional input',
  'Tools',
  'Allowed',
  'Output',
  'Artifacts',
  'Quality',
  'Stop',
  'On failure',
  'Verification',
  'Next'
]

it.each(NEW_SKILLS)('Skill %s hat einen für die App lesbaren Kopf und einen vollständigen Vertrag', (name) => {
  const body = readFileSync(join('.claude', 'skills', name, 'SKILL.md'), 'utf8')
  const head: unknown = parse(/^---\n([\s\S]*?)\n---/u.exec(body.replaceAll('\r\n', '\n'))?.[1] ?? '')
  expect(head).toMatchObject({ name, description: expect.any(String) })
  const rows = [...body.matchAll(/^\| ([A-Z][a-z ]+) \| \S/gmu)].map((m) => m[1])
  expect(rows).toEqual(expect.arrayContaining(CONTRACT))
  expect(body).toContain('Done when:')
})

describe('Szenarien', () => {
  it('1 · Neue Produktidee: mit Recherche von der Discovery bis zur Wirkung', () => {
    const run = play(MAIN, IDEA, {
      ...PASS,
      aufnehmen: intake('discovery'),
      wahl: phase('discovery', 'loesung', 'verfeinerung', 'lieferung', 'release', 'wirkung', 'ende'),
      'discovery/entscheid': [{ discoveryEntscheid: 'forschen' }, { discoveryEntscheid: 'weiter' }]
    })
    expect(run.status).toBe('completed')
    expect(calls(run.steps)).toEqual(['discovery', 'loesung', 'verfeinerung', 'lieferung', 'release', 'wirkung'])
    expect(run.steps.filter((s) => s === 'discovery/recherche')).toHaveLength(2)
    expect(run.steps).toContain('loesung/clickdummy')
  })

  it('1b · Eine verworfene Idee endet, ohne dass etwas gebaut wird', () => {
    const run = play(MAIN, IDEA, {
      aufnehmen: intake('discovery'),
      wahl: phase('discovery', 'ende'),
      'discovery/entscheid': [{ discoveryEntscheid: 'verwerfen' }]
    })
    expect(run.status).toBe('completed')
    expect(calls(run.steps)).toEqual(['discovery'])
    expect(run.steps).toContain('discovery/festhalten')
  })

  it('2 · Neues Minimap-Feature: Einstieg bei der Lösung, Befunde führen zurück zum Entwurf', () => {
    const run = play(MAIN, IDEA, {
      ...PASS,
      aufnehmen: intake('standard'),
      wahl: phase('loesung', 'verfeinerung', 'lieferung', 'ende'),
      'loesung/entscheid': [{ loesungEntscheid: 'entwurf' }, { loesungEntscheid: 'weiter' }]
    })
    expect(calls(run.steps)).toEqual(['loesung', 'verfeinerung', 'lieferung'])
    expect(run.steps.filter((s) => s === 'loesung/clickdummy')).toHaveLength(2)
    expect(run.steps.filter((s) => s === 'loesung/anforderungen')).toHaveLength(1)
    expect(run.steps.filter((s) => s === 'loesung/planpruefung')).toHaveLength(2)
  })

  it('3 · Kleiner Bugfix: nur Lieferung, mit unabhängigem Beleg', () => {
    const run = play(MAIN, IDEA, { ...PASS, aufnehmen: intake('fast'), wahl: phase('lieferung', 'ende') })
    expect(run.steps).toEqual([
      'aufnehmen',
      'wahl',
      'lieferung',
      'lieferung/bauen',
      'lieferung/vorbereiten',
      'lieferung/belegen',
      'lieferung/entscheid',
      'lieferung/mergen',
      'lieferung/festhalten',
      'wahl'
    ])
  })

  it('4 · Komplexe Architekturänderung: ohne Oberfläche, Technik geklärt, untragfähige Architektur geht zurück', () => {
    const run = play(MAIN, IDEA, {
      ...PASS,
      aufnehmen: intake('komplex'),
      wahl: phase('loesung', 'verfeinerung', 'lieferung', 'ende'),
      'loesung/anforderungen': [{ oberflaeche: false }],
      'loesung/entscheid': [{ loesungEntscheid: 'technik' }, { loesungEntscheid: 'weiter' }]
    })
    expect(run.steps).not.toContain('loesung/clickdummy')
    expect(run.steps.filter((s) => s === 'loesung/technik')).toHaveLength(2)
    expect(run.steps).toEqual(expect.arrayContaining(['lieferung/zusammenspiel', 'lieferung/qualitaet']))
  })

  it('5 · Kritischer Produktionsfehler: Hotfix, Release, Störung im Release führt wieder zum Hotfix', () => {
    const run = play(MAIN, IDEA, {
      ...PASS,
      aufnehmen: intake('hotfix'),
      wahl: phase('hotfix', 'release', 'hotfix', 'release', 'ende'),
      'hotfix/freigabe': [{ hotfixBelegt: false }, { hotfixBelegt: true }],
      'release/beobachten': [{ stoerung: true }, { stoerung: false }]
    })
    expect(calls(run.steps)).toEqual(['hotfix', 'release', 'hotfix', 'release'])
    expect(run.steps.filter((s) => s === 'hotfix/beheben')).toHaveLength(3)
    expect(run.steps.filter((s) => s === 'hotfix/nachbereitung')).toHaveLength(2)
  })

  it('5b · Zurückziehen statt beheben löst kein Release aus, wird aber nachbereitet', () => {
    const run = play(MAIN, IDEA, {
      aufnehmen: intake('hotfix'),
      wahl: phase('hotfix', 'ende'),
      'hotfix/entscheid': [{ hotfixWeg: 'zurueckziehen' }]
    })
    expect(calls(run.steps)).toEqual(['hotfix'])
    expect(run.steps).toEqual(expect.arrayContaining(['hotfix/zurueckziehen', 'hotfix/nachbereitung']))
  })

  it('6 · UX-Verbesserung nach Rückmeldung: verfehlte Wirkung führt zurück in die Discovery', () => {
    const run = play(MAIN, IDEA, {
      ...PASS,
      aufnehmen: intake('standard'),
      wahl: phase('wirkung', 'discovery', 'loesung', 'verfeinerung', 'lieferung', 'release', 'wirkung', 'ende'),
      'wirkung/entscheid': [
        { wirkung: 'verfehlt', abgeschlossen: false },
        { wirkung: 'erreicht', abgeschlossen: true }
      ]
    })
    expect(calls(run.steps)).toEqual([
      'wirkung',
      'discovery',
      'loesung',
      'verfeinerung',
      'lieferung',
      'release',
      'wirkung'
    ])
    expect(run.steps.filter((s) => s === 'wirkung/verbessern')).toHaveLength(2)
    expect(run.steps).not.toContain('discovery/recherche')
  })

  it('7 · Unterbrochener Lauf: pausiert, als Datei gesichert und am selben Schritt fortgesetzt', () => {
    const def = definition(`${MAIN}-verfeinerung`)
    const first = ok(startWorkflow(def, 'r', { 'start.gegenstand': 'x.md', 'start.profil': 'standard' }))
    const cut = next(def, first.state, { kind: 'complete', ...ref(first.state) })
    const paused = next(def, cut.state, { kind: 'pause', runId: 'r', revision: cut.state.revision })
    const restored = structuredClone(paused.state)
    const resumed = next(def, restored, { kind: 'resume', runId: 'r', revision: restored.revision })
    expect(resumed.state.completed).toEqual(['schneiden'])
    expect(resumed.state.pending.map((p) => p.nodeId)).toEqual(['spur'])
  })

  it('8 · Geänderte Anforderung während der Umsetzung: zurück zur Lösung, dann neu geschnitten und geliefert', () => {
    const run = play(MAIN, IDEA, {
      ...PASS,
      aufnehmen: intake('standard'),
      wahl: phase('lieferung', 'loesung', 'verfeinerung', 'lieferung', 'ende'),
      'lieferung/entscheid': [{ lieferEntscheid: 'anforderung' }, { lieferEntscheid: 'fertig' }]
    })
    expect(calls(run.steps)).toEqual(['lieferung', 'loesung', 'verfeinerung', 'lieferung'])
    expect(run.steps.filter((s) => s === 'lieferung/mergen')).toHaveLength(1)
  })

  it('mergt nicht ohne grüne CI und vollständige Belege, auch wenn jemand „fertig“ sagt', () => {
    const run = play(MAIN, IDEA, {
      ...PASS,
      aufnehmen: intake('fast'),
      wahl: phase('lieferung', 'ende'),
      'lieferung/vorbereiten': [{ ciGruen: false }, { ciGruen: true }],
      'lieferung/belegen': [{ belegt: true }, { belegt: false }, { belegt: true }]
    })
    expect(run.steps.filter((s) => s === 'lieferung/nachbessern')).toHaveLength(2)
    expect(run.steps.filter((s) => s === 'lieferung/entscheid')).toHaveLength(3)
    expect(run.steps.filter((s) => s === 'lieferung/mergen')).toHaveLength(1)
  })

  it('fragt nach einem Tippfehler noch einmal, statt weiterzugehen', () => {
    const run = play(MAIN, IDEA, { aufnehmen: intake('fast'), wahl: phase('Lieferung!', 'ende') })
    expect(run.steps).toEqual(['aufnehmen', 'wahl', 'wahl'])
  })
})
