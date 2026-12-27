/**
 * Anwendungsfall „Ein Feature ändern“ (workflow-board/80): anlegen, bearbeiten, einem Epic zuordnen, einstellen und
 * wiederbeleben, dazu Sessions an Feature und Epic. Alle laufen ohne Fenster und schreiben denselben Weg wie das Board.
 *
 * Die Marken `autopilot` und `fastlane` nimmt keine davon: Die setzt nur der Mensch (E124, E258). Keine löscht eine Datei
 * oder startet eine Session. Rein.
 */
import * as v from 'valibot'
import { epicId } from '../../contract/workflow-board'
import { sessionId } from '../../contract/values'
import { FILE_REASONS } from '../../file-problem'
import { featureSlug, featureText, MAX_ASSIGNED_FEATURES, sunsetReason } from '../../workflow/feature-fields'
import { newTicketFields } from '../../workflow/new-ticket'
import { MAX_UNLINKED_SESSIONS } from '../../workflow/ticket-change-fields'
import { COMMON_REASONS, defineOperation } from '../define-operation'
import { BOARD_REASONS, MAY_START_RUNS } from './work-with-the-board'

const change = { useCase: 'change-a-feature', access: 'control', effect: 'write', needsApp: true } as const

/** Der gelesene Stand der `spec.md`; leer, solange es keine gibt. */
const revision = v.pipe(v.string(), v.maxLength(128))
const at = { feature: newTicketFields.feature, revision }
const epicOrNone = v.nullable(epicId)

/** Ein Feature nach einer Änderung an seiner `spec.md`. */
const changed = v.strictObject({ feature: v.string(), revision: v.string() })
/** Nach Einstellen oder Wiederbeleben dazu, wie viele Tickets ihren Status wechselten. */
const ticketsChanged = v.strictObject({ ...changed.entries, tickets: v.number(), worktreesKnown: v.boolean() })

/** Was jede Änderung an einer `spec.md` ablehnen kann. */
const REASONS = { ...COMMON_REASONS, 'write-failed': BOARD_REASONS['write-failed'] } as const

/** Einstellen und Wiederbeleben gelten für den Stand beim Schreiben und nehmen darum keinen gelesenen. */
const SUNSET_REASONS = { 'not-found': REASONS['not-found'], 'write-failed': REASONS['write-failed'] } as const

const WHICH =
  ' "feature" is its id from board.show; the reply has the new revision of its spec.md. not-found: no such feature. ' +
  'outside-scope: its folder leads out of the environment. write-failed: a file could not be written and is as it was; ' +
  '"file" in "detail" says which one and why.'
const COMMON = WHICH + ' revision-changed: someone changed spec.md; read the board again and decide anew.'
const EPIC =
  ' "epic" is an id from "epics" in the config of the board (board.watch-config); whether it exists is not checked.'

export const boardCreateFeature = defineOperation({
  ...change,
  id: 'board.create-feature',
  idempotent: false,
  input: v.strictObject({
    feature: featureSlug,
    ...featureText,
    epic: v.optional(epicId),
    /** Ersetzt für dieses Feature die Einstellung `featureSession` des Boards. */
    firstTicket: v.optional(v.boolean()),
    /** Ergänzt einen vorhandenen Ordner nur um das, was fehlt. */
    complete: v.optional(v.boolean())
  }),
  output: v.strictObject({
    ...changed.entries,
    folder: v.string(),
    /** Das Ticket „Erstes Konzept“, wenn eines entstand. */
    ticket: v.optional(v.string()),
    worktreesKnown: v.boolean()
  }),
  reasons: {
    'invalid-name': 'other',
    'reserved-name': 'other',
    'name-taken': 'other',
    'board-unavailable': BOARD_REASONS['board-unavailable'],
    'write-failed': BOARD_REASONS['write-failed']
  },
  description:
    'Creates a feature of the board: a folder with a spec.md that has "title" and "description", and a folder for its ' +
    'tickets. "feature" is the name of the folder and the id of the feature: lower-case letters, digits and hyphens. ' +
    '"firstTicket" says whether it also gets a first ticket for the concept; without it the setting of the board ' +
    'decides. No session starts. The reply names the "folder", that "ticket" and the revision of spec.md. With ' +
    '"complete": true a folder that exists already gets only what is missing; nothing in it is replaced, only "epic" ' +
    'is set.' +
    EPIC +
    MAY_START_RUNS +
    ' invalid-name: another character in the name. reserved-name: Windows does not allow the name. name-taken: the ' +
    'folder exists. board-unavailable: the folder of the tickets cannot be used; board.check-root says why. ' +
    'write-failed: a file could not be written; "file" in "detail" says which one, why, and what was left. What this ' +
    'call had begun is removed again.',
  example: { feature: 'checkout', title: 'Checkout', description: 'Customers pay in one step.' }
})

export const boardEditFeature = defineOperation({
  ...change,
  id: 'board.edit-feature',
  input: v.strictObject({ ...at, ...featureText, epic: v.optional(epicOrNone) }),
  output: changed,
  reasons: REASONS,
  description:
    'Changes the title and description of a feature in its spec.md; the folder and the rest of the file stay. ' +
    '"revision" is the revision of the feature from board.show, empty if it has no spec.md. Always give both texts; ' +
    'they replace the old ones. "epic" sets the epic, null removes it, without it the epic stays.' +
    EPIC +
    ' The marks autopilot and fastlane are up to the human.' +
    COMMON,
  example: { feature: 'checkout', revision: '9f86d081884c7d65', title: 'Checkout', description: 'Pay in one step.' }
})

export const boardAssignEpic = defineOperation({
  ...change,
  id: 'board.assign-epic',
  input: v.strictObject({
    epic: epicOrNone,
    features: v.pipe(v.array(v.strictObject(at)), v.minLength(1), v.maxLength(MAX_ASSIGNED_FEATURES))
  }),
  output: v.strictObject({
    features: v.array(
      v.strictObject({
        feature: v.string(),
        /** Der neue Stand; fehlt, wenn das Feature blieb, wie es war. */
        revision: v.optional(v.string()),
        reason: v.optional(
          v.picklist(['not-found', 'outside-scope', 'credential-file', 'revision-changed', 'write-failed'])
        ),
        /** Zu `write-failed` und `outside-scope`: die Datei und warum sie nicht ging. */
        file: v.optional(v.strictObject({ reason: v.picklist(FILE_REASONS), entry: v.string() }))
      })
    )
  }),
  reasons: {},
  description:
    'Puts features into an epic, or takes them out with "epic": null. Only the line epic in each spec.md changes.' +
    EPIC +
    ' "features" lists each feature with its "revision" from board.show, empty if it has no spec.md. The reply says for ' +
    'each its new "revision", or in "reason" why it stayed as it was; one that fails does not stop the others. ' +
    'not-found: no such feature. outside-scope: its folder leads out of the environment. revision-changed: someone ' +
    'changed spec.md; read the board again. write-failed: "file" says why.',
  example: { epic: 'launch', features: [{ feature: 'checkout', revision: '9f86d081884c7d65' }] }
})

export const boardSunsetFeature = defineOperation({
  ...change,
  id: 'board.sunset-feature',
  input: v.strictObject({ feature: at.feature, reason: v.optional(sunsetReason) }),
  output: ticketsChanged,
  reasons: SUNSET_REASONS,
  description:
    'Ends work on a feature that is no longer pursued: its open tickets become wontfix and remember their status, then ' +
    'spec.md says sunset with the "reason". Undo it with board.revive-feature. "tickets" in the reply is how many ' +
    'changed. If a file cannot be written, the feature stays active and "done" in "file" says how many tickets were ' +
    'changed before; the same call goes on from there.' +
    WHICH,
  example: { feature: 'checkout', reason: 'Replaced by the new shop.' }
})

export const boardReviveFeature = defineOperation({
  ...change,
  id: 'board.revive-feature',
  input: v.strictObject({ feature: at.feature, restoreTickets: v.optional(v.boolean()) }),
  output: ticketsChanged,
  reasons: SUNSET_REASONS,
  description:
    'Makes a sunset feature active again. With "restoreTickets": true the tickets that became wontfix with it get their ' +
    'status back; "tickets" in the reply is how many. If a file cannot be written, "done" in "file" says how many ' +
    'tickets were changed before; the same call goes on from there.' +
    MAY_START_RUNS +
    WHICH,
  example: { feature: 'checkout', restoreTickets: true }
})

export const boardLinkFeatureSession = defineOperation({
  ...change,
  id: 'board.link-feature-session',
  input: v.strictObject({ feature: at.feature, session: sessionId }),
  output: changed,
  reasons: REASONS,
  description:
    'Links an agent session (its id) to a feature itself, not to one of its tickets. The session is neither started ' +
    `nor checked; one that is linked already changes nothing.${COMMON}`,
  example: { feature: 'checkout', session: '4b1d5f0e-3c1a-4d52-9d3e-0a6f2f6f9f10' }
})

export const boardUnlinkFeatureSession = defineOperation({
  ...change,
  id: 'board.unlink-feature-session',
  input: v.strictObject({
    feature: at.feature,
    /** Alle IDs einer Session, die heutige und frühere (sessions/55). */
    sessions: v.pipe(v.array(sessionId), v.minLength(1), v.maxLength(MAX_UNLINKED_SESSIONS))
  }),
  output: changed,
  reasons: REASONS,
  description:
    'Unlinks sessions (their ids) from a feature; the sessions stay. An id that is not linked changes nothing.' +
    COMMON,
  example: { feature: 'checkout', sessions: ['4b1d5f0e-3c1a-4d52-9d3e-0a6f2f6f9f10'] }
})

export const boardLinkEpicSession = defineOperation({
  ...change,
  id: 'board.link-epic-session',
  input: v.strictObject({ epic: epicId, session: sessionId }),
  output: v.strictObject({ epic: v.string() }),
  reasons: { 'write-failed': BOARD_REASONS['write-failed'] },
  description:
    'Links an agent session (its id) to an epic of your environment. Only Minimap on this computer remembers it; no ' +
    'file of the project changes. The session is neither started nor checked.' +
    EPIC +
    ' write-failed: Minimap could not save it.',
  example: { epic: 'launch', session: '4b1d5f0e-3c1a-4d52-9d3e-0a6f2f6f9f10' }
})
