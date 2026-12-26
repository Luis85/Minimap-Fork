/**
 * Anwendungsfall „Entscheiden, was Workflows dürfen“ (workflow-board/89, E123): `workflows.grant` erteilt Rechte,
 * `workflows.revoke` entzieht sie, `workflows.save-secret` legt ein Geheimnis ab, `workflows.activate` schaltet einen
 * Auslöser ein. Alle vier löst nur der Mensch am Fenster aus: Kein Agent gibt einem Workflow Rechte, unter denen er danach
 * selbst startet. Erteilen führt nichts aus; Starten, Einschalten und Probelauf antworten ohne Erteilung `denied`. Rein.
 */
import * as v from 'valibot'
import { runActivation, runGrant, runKey, secretToSave } from '../../contract/workflow-runs'
import { defineOperation } from '../define-operation'

/** Was die vier gemeinsam haben. */
const decision = {
  useCase: 'decide-what-workflows-may-do',
  access: 'control',
  effect: 'write',
  needsApp: true,
  callers: 'human'
} as const

const done = v.strictObject({})
const FOR_THE_HUMAN = 'For the human only, in the Minimap window: '

/** Warum es für eine Fassung keinen Wirkungsplan gibt oder das Register nicht zu schreiben ist. */
const planReasons = {
  unavailable: 'other',
  changed: 'conflict',
  denied: 'other',
  profile: 'other',
  target: 'other',
  sensitive: 'other'
} as const
/** Warum das Laufjournal nicht weiterhilft. */
const journalReasons = { missing: 'absent', conflict: 'conflict', corrupt: 'other' } as const

export const workflowsGrant = defineOperation({
  ...decision,
  id: 'workflows.grant',
  idempotent: false,
  input: v.strictObject({ right: runGrant }),
  /** Nur bei `service-test`: die Kennung, unter der der erlaubte Probelauf startet. */
  output: v.strictObject({ runId: v.optional(runKey) }),
  reasons: { ...planReasons, ...journalReasons },
  description:
    `${FOR_THE_HUMAN}grants one kind of right and runs nothing. "version": the rights of the effect plan of one published ` +
    'version ("keys") and of the workflows it calls ("calls"), all or none. "service-test": the rights of one step for ' +
    'a single test run; the reply names its id. "interceptor": the consent an extension asked for before it checks ' +
    'this run. denied: a right of the plan is missing in "keys", or nobody asked for this consent. changed: no such ' +
    'version in this file. conflict: the run has moved on. unavailable: the register of grants cannot be read or written.'
})

export const workflowsRevoke = defineOperation({
  ...decision,
  id: 'workflows.revoke',
  input: v.strictObject({ file: runKey }),
  output: done,
  reasons: { unavailable: 'other' },
  description:
    `${FOR_THE_HUMAN}takes back all rights of the published version in "file"; its next step that needs one is ` +
    'refused. unavailable: the register of grants cannot be read or written, nothing changed.'
})

export const workflowsSaveSecret = defineOperation({
  ...decision,
  id: 'workflows.save-secret',
  input: secretToSave,
  /** Leer: Der Wert steht in keiner Antwort, keinem Protokoll, keinem Ereignis und keinem Journal. */
  output: done,
  reasons: { unavailable: 'other' },
  description:
    `${FOR_THE_HUMAN}stores a secret for the workflows of this environment, encrypted on this computer. No reply ever ` +
    'shows it; a workflow only names it. unavailable: no secure storage on this computer, nothing was stored.'
})

export const workflowsActivate = defineOperation({
  ...decision,
  id: 'workflows.activate',
  input: runActivation,
  output: done,
  reasons: {
    ...planReasons,
    ...journalReasons,
    'invalid-definition': 'other',
    loop: 'other',
    inputs: 'other',
    unattended: 'other'
  },
  description:
    `${FOR_THE_HUMAN}switches on the trigger of a published version; from then on it starts runs by itself. It grants ` +
    'nothing: denied means that rights are missing (workflows.grant) or the workflow is assigned to someone else. ' +
    'changed: there is a newer version, or not this one. invalid-definition: it has no automatic trigger. loop: it ' +
    'would start itself again, also through other workflows. inputs: it needs values nobody gives. unattended: an ' +
    'agent step cannot start without a human. conflict: another activation came in between.'
})
