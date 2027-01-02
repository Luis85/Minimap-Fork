/**
 * Anwendungsfall „Die Roadmap lesen“ (remote-control/570): `roadmap.read` nennt die Vorhaben aus
 * `docs/ueberblick/roadmap.md` der Umgebung mit ihrem Fortschritt aus dem Board. Dieselbe Antwort bekommen Fenster, CLI,
 * Agenten und ein gekoppeltes Gerät. Sie schreibt nichts und braucht weder Git noch GitHub. Rein.
 */
import * as v from 'valibot'
import { HORIZONS, PROBLEMS, ROADMAP_ENTRY } from '../../roadmap/parser'
import { COLUMN_ROLES, PLAN_PROBLEMS } from '../../roadmap/progress'
import { CREDENTIAL_WORDS, defineOperation } from '../define-operation'

/**
 * Was in den Zahlen fehlt:
 * - `tickets`: Das Board ist nicht lesbar; dann hat kein Vorhaben Zahlen.
 * - `some-tickets`: Das Board lässt Tickets weg, weil sie nicht lesbar sind oder über seinen Grenzen liegen.
 * - `worktrees`: Git konnte die Worktrees nicht nennen; es zählt nur der Hauptordner.
 * - `merged-pull-requests`, `open-pull-requests`: Diese Fassung liest sie nicht; `npm run ueberblick` nennt sie.
 */
const MISSING_SOURCES = ['tickets', 'some-tickets', 'worktrees', 'merged-pull-requests', 'open-pull-requests'] as const

const count = v.pipe(v.number(), v.safeInteger(), v.minValue(0))
/** Ein Feld der Datei; `null`: nicht angegeben. */
const field = v.nullable(v.string())
const columns = v.array(v.strictObject({ title: v.string(), role: v.picklist(COLUMN_ROLES), count }))

const progress = v.variant('basis', [
  v.strictObject({
    basis: v.literal('release'),
    columns,
    done: count,
    total: count,
    discarded: count,
    missing: count,
    partly: v.boolean()
  }),
  v.strictObject({ basis: v.literal('shipped'), columns, shipped: count, partly: v.boolean() }),
  v.strictObject({ basis: v.literal('release-unavailable'), reason: v.picklist(PLAN_PROBLEMS) }),
  v.strictObject({ basis: v.literal('references'), columns, total: count }),
  v.strictObject({ basis: v.literal('none') }),
  v.strictObject({ basis: v.literal('tickets-unavailable') })
])

const undertaking = v.strictObject({
  /** Aus dem Titel, im Dokument eindeutig; er bleibt, wenn das Vorhaben den Platz wechselt. */
  id: v.string(),
  title: v.string(),
  why: field,
  doneWhen: field,
  decision: v.variant('kind', [
    v.strictObject({ kind: v.literal('decided'), on: v.string(), by: v.string() }),
    v.strictObject({ kind: v.literal('proposed') }),
    v.strictObject({ kind: v.literal('unreadable') })
  ]),
  waitsFor: field,
  release: field,
  references: v.array(
    v.variant('kind', [
      v.strictObject({ kind: v.picklist(['epic', 'area', 'without']), id: v.string() }),
      v.strictObject({ kind: v.literal('pull-request'), number: count }),
      v.strictObject({ kind: v.picklist(['all', 'bugs']) })
    ])
  ),
  progress,
  problems: v.array(v.strictObject({ kind: v.picklist(PROBLEMS), value: v.exactOptional(v.string()) }))
})

export const roadmapRead = defineOperation({
  id: 'roadmap.read',
  useCase: 'read-the-roadmap',
  access: 'see',
  effect: 'read',
  needsApp: true,
  input: v.strictObject({}),
  output: v.strictObject({
    /** Immer alle vier, in ihrer Folge; die Vorhaben darin in der Folge der Datei. */
    sections: v.array(v.strictObject({ horizon: v.picklist(HORIZONS), undertakings: v.array(undertaking) })),
    unknownSections: v.array(v.string()),
    missingSources: v.array(v.picklist(MISSING_SOURCES))
  }),
  reasons: {
    /** Das Projekt hat keine Roadmap. */
    'roadmap-missing': 'absent',
    /** Sie ist da, lässt sich aber nicht als Text lesen; die Einzelheit nennt den Grund. */
    'roadmap-unreadable': 'other',
    /** Mehr Vorhaben, als Minimap auf einmal rechnet (`MAX_UNDERTAKINGS`). */
    'too-many-undertakings': 'other'
  },
  description:
    `The roadmap of your environment (${ROADMAP_ENTRY}) with the progress of each undertaking, in the sections now, ` +
    'next, later and not (deliberately not done). null in "why", "doneWhen", "waitsFor" or "release" means the file does ' +
    'not say. "decision" is "proposed" until the human has decided. "progress.basis" says where the numbers come from: ' +
    '"release" counts the scope of the release it names ("missing" entries are not on the board, "partly": part of the ' +
    'plan file is invalid and not counted), "shipped" is the fixed number of a published release, "references" counts all ' +
    'tickets of the epics and areas it points to, old ones included, so it is no measure of how far the undertaking is. ' +
    'With a release, a "without" reference has no effect. "release-unavailable": it names a release whose plan file could not be used. "problems" names what is wrong with one ' +
    'undertaking; the others stay readable. "missingSources" says what the numbers leave out. Writes nothing. ' +
    'too-many-undertakings: the file names more than 200. ' +
    'roadmap-missing: the project has no roadmap. roadmap-unreadable: the file is not readable text or is too large; ' +
    `"detail.file" says why. outside-scope: the file is not inside this environment. ${CREDENTIAL_WORDS}`
})
