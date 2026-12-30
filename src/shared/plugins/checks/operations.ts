/**
 * Anwendungsfall „Checks bedienen“ (checks/04): auflisten, ansehen, starten, abbrechen und Ergebnisse lesen. Für Fenster,
 * CLI und Agenten dieselben Einträge; die Handler stehen in `src/main/ipc/plugins/checks/operations.ts`. Rein.
 */
import * as v from 'valibot'
import { COMMON_REASONS, defineOperation } from '../../agent-api/define-operation'
import { planReasons, startReasons, steerReasons } from '../../agent-api/workflow-run-reasons'
import { PULL_ID, CHECK_EVENTS, CHECK_NAME, CHECK_PROBLEMS, MAX_CHECK_BYTES } from '../../checks/model'
import { MEASURED_STATES } from '../../checks/measurements'
import { CHECK_STATES, STEP_STATES } from '../../checks/results'
import { runKey, versionFields } from '../../contract/workflow-runs'
import { holdReasonSchema } from '../../workflows/journal'

const common = { useCase: 'use-checks', needsApp: true } as const
const read = { ...common, access: 'see', effect: 'read' } as const
const change = { ...common, access: 'control', effect: 'write' } as const
/** Der volle Pfad eines Worktrees der Umgebung; ohne ihn gilt der, in dem der Aufrufer selbst arbeitet (checks/13). */
const place = { worktree: v.optional(runKey), pull: v.optional(v.pipe(v.string(), v.regex(PULL_ID))) }
const named = v.strictObject({ name: runKey, ...place })
const run = v.strictObject({ run: runKey })
const RESULT_ROWS = 20

const tagFields = {
  category: v.optional(v.string()),
  labels: v.optional(v.array(v.string())),
  /** Die Quelldateien, für die er wesentlich ist (checks/18). */
  covers: v.optional(v.array(v.string()))
}
const checkFields = {
  name: v.string(),
  title: v.string(),
  /** Der Pull Request, zu dem er gehört (checks/20); fehlt bei einem Check des Projekts. */
  pull: v.optional(v.string()),
  ...tagFields,
  /** Das Skript, oder bei einer Gruppe ihre Checks der Reihe nach. */
  run: v.optional(v.string()),
  /** Statt eines Skripts: der Befehl für die Kommandozeile. */
  command: v.optional(v.string()),
  checks: v.optional(v.array(v.string())),
  /** Bei einer Sichtprüfung: was ein Mensch ansehen und bestätigen soll. */
  confirm: v.optional(v.string()),
  /** Statt dessen ein Markdown-Dokument, das ein Mensch am Pull Request liest und annimmt (checks/24). */
  document: v.optional(v.string()),
  timeoutMs: v.optional(v.number()),
  on: v.array(v.picklist(CHECK_EVENTS)),
  required: v.boolean(),
  /** Die offene Gruppe, zu der er an seinem Pull Request gehört (checks/25). */
  group: v.optional(v.string()),
  /** Als dieser Workflow läuft er; so gibt ihn der Mensch frei. */
  workflow: v.strictObject(versionFields)
}

const PLACE =
  'An agent that works in a worktree of the environment uses the checks there; "worktree", the full path of a worktree, ' +
  'names another one, and the path of the environment its own folder. outside-scope: it is none of them. "pull", the id of a pull request from pull-requests.list, ' +
  'means the folder that has its branch checked out. no-branch: no folder of your project has it, or the record there names another branch. '
const unreadable = { unavailable: planReasons.unavailable, 'no-branch': 'other' } as const
const unknown = { 'not-found': COMMON_REASONS['not-found'], ...unreadable } as const
const UNREADABLE = 'unavailable: the folder with the checks cannot be read. '
const elsewhere = { remote: 'other', open: 'other' } as const
const ELSEWHERE =
  'remote: this check runs elsewhere, Minimap neither runs nor approves it. open: an open group never runs itself, its checks at the pull request do. '
const NO_CHECK = 'not-found: there is no valid check with this name; checks.list also names the problems. '

const checksList = defineOperation({
  ...read,
  id: 'checks.list',
  input: v.strictObject({ ...place, category: v.optional(v.string()), label: v.optional(v.string()) }),
  output: v.strictObject({
    checks: v.array(v.strictObject(checkFields)),
    /** Checks, die woanders laufen (checks/19); `remote` ist ihr Name dort. */
    remotes: v.array(
      v.strictObject({
        name: v.string(),
        title: v.string(),
        required: v.boolean(),
        pull: v.optional(v.string()),
        ...tagFields,
        group: v.optional(v.string()),
        remote: v.string()
      })
    ),
    /** Gruppen, die jeder Pull Request selbst füllt (checks/25). */
    groups: v.array(v.strictObject({ name: v.string(), title: v.string(), required: v.boolean(), ...tagFields })),
    problems: v.array(
      v.strictObject({
        file: v.string(),
        pull: v.optional(v.string()),
        field: v.optional(v.string()),
        reason: v.picklist(CHECK_PROBLEMS)
      })
    )
  }),
  reasons: unreadable,
  description:
    'The checks of your project: each is a YAML file .minimap/checks/<name>.yaml that names a Node script ' +
    '("run"), a command line ("command", such as npm run lint, one line, run by the shell of this computer in the folder that is checked; exit code 0 ' +
    'passes), both with an optional "timeout" such as 90s or 5m (default 60s), other checks ("checks", a group, run in order until one fails) or what a ' +
    'human has to look at ("confirm", a text; only the human can say whether it passed, no agent), a Markdown document of the project that a human reads and accepts for one commit of a pull request ("document", such as DEFINITION_OF_DONE.md; it never runs, needs no approval and cannot be in a group) or the name of a check that runs elsewhere, such as in CI ("remote"; listed in "remotes", never run here, its pull request shows the result GitHub or Azure DevOps reports), and ' +
    'optionally "title", "on" (opened, commit-pushed, ready-for-review; not with "remote" or "document"), "required", "category", "labels" and "covers" (the source files it is essential for, such as src/shared/checks/**; the last three only sort and need no new approval). "category" and "label" keep only matching checks. With "on" a check runs by itself on the exact ' +
    'commit of a pull request, in a worktree of its own, once the human switched it on under Autopilots or on a phone, where they may pick other events; a new ' +
    'commit ends the run on the older one. An empty list, "checks: []", is an open group of the project ("groups"): it stands at every pull request, whose ' +
    'own checks join it with "group: <its name>". It has passed once all of them have; while it is empty it has not. To add or ' +
    'change a check, use checks.save or edit its file. ' +
    `"problems" names each file and field that is not valid; the other checks still work. ${PLACE}${UNREADABLE}`
})

const checkName = v.pipe(v.string(), v.regex(CHECK_NAME))
const revision = v.pipe(v.string(), v.nonEmpty())
/** Warum der Text keine gültige Definition ist: die Worte aus `CHECK_PROBLEMS`; ein Pfad nach draußen heißt überall `outside-scope`. */
const textReasons = {
  yaml: 'other',
  field: 'other',
  choice: 'other',
  value: 'other',
  event: 'other',
  script: 'other',
  document: 'other',
  check: 'other',
  group: 'other',
  cycle: 'other',
  project: 'other'
} as const
const ownOnly = { 'pull-closed': 'other', required: 'other' } as const
const OWN_ONLY =
  'With "pull" the check belongs to that pull request alone (.minimap/pull-requests/<id>/checks/, without "on"); the checks of ' +
  'the project hold there too and cannot be changed through it. pull-closed: the pull request is merged or closed. required: ' +
  'only the human may remove a required check of a pull request, make it optional or take a check out of a required open group. '
const WRITE_FAILED = 'write-failed: the file could not be written or is a link; "file" in "detail" says why. '

const checksSource = defineOperation({
  ...read,
  id: 'checks.source',
  input: v.strictObject({ name: checkName, ...place }),
  output: v.strictObject({
    file: v.string(),
    text: v.string(),
    revision: v.string(),
    problems: v.array(v.strictObject({ field: v.optional(v.string()), reason: v.picklist(CHECK_PROBLEMS) }))
  }),
  reasons: unknown,
  description:
    'The YAML text of one check, also of one that is not valid ("problems" says why), and its "revision" for ' +
    'checks.save and checks.remove. not-found: there is no file for this name. unavailable: it cannot be read, or it is a link.',
  example: { name: 'lint' }
})

const checksSave = defineOperation({
  ...change,
  id: 'checks.save',
  input: v.strictObject({
    name: checkName,
    text: v.pipe(v.string(), v.maxBytes(MAX_CHECK_BYTES)),
    /** `null` legt neu an. */
    revision: v.nullable(revision),
    ...place
  }),
  output: v.strictObject({ file: v.string(), revision: v.string() }),
  reasons: {
    ...textReasons,
    ...ownOnly,
    'no-branch': 'other',
    ...{ exists: 'conflict', changed: 'conflict', 'write-failed': 'other' },
    unavailable: planReasons.unavailable
  },
  description:
    'Writes .minimap/checks/<name>.yaml in your folder ("worktree" as in checks.list), only if "text" is valid there; its fields ' +
    'are described in checks.list. "revision" comes from checks.source, or is null for a new check. Write a script ' +
    'before the check that runs it. Nothing is approved: new content needs a new approval by the human (workflows.request-grant). Not valid, ' +
    'nothing written, "detail.path" names the field: yaml: not a YAML mapping. field: no such field here. choice: ' +
    'exactly one of "run", "command", "checks", "confirm", "document" and "remote" is needed. value: it does not fit. event: unknown event in "on". script: no ' +
    'script at "run". document: no Markdown document at "document". check: a check in "checks" does not exist, is not valid or is a document. group: there is no open group with the name in "group" in this folder. cycle: the group contains itself. ' +
    'project: a check of the project has this name. ' +
    `exists: there is one already. changed: it has another revision by now, read it again. ${OWN_ONLY}${WRITE_FAILED}${UNREADABLE}`,
  example: { name: 'lint', text: 'title: Lint\nrun: scripts/lint.mjs\n', revision: null }
})

const checksRemove = defineOperation({
  ...change,
  id: 'checks.remove',
  destructive: true,
  input: v.strictObject({ name: checkName, revision, ...place }),
  output: v.strictObject({ file: v.string() }),
  reasons: { ...{ referenced: 'other', changed: 'conflict', 'write-failed': 'other' }, ...ownOnly, ...unknown },
  description:
    'Deletes the YAML file of a check; its script, its runs and its measurements stay. "revision" comes from ' +
    'checks.source. referenced: a group still names it. changed: it has another revision by now, read it again. ' +
    `not-found: there is no file for this name. ${OWN_ONLY}${WRITE_FAILED}${UNREADABLE}`,
  example: { name: 'lint', revision: 'a1b2c3' }
})

const checksLink = defineOperation({
  ...change,
  id: 'checks.link',
  input: v.strictObject({
    name: checkName,
    covers: v.pipe(v.array(v.pipe(v.string(), v.nonEmpty(), v.maxLength(500))), v.maxLength(100)),
    ...place
  }),
  output: v.strictObject({ file: v.string(), revision: v.string() }),
  reasons: {
    ...textReasons,
    ...ownOnly,
    ...{ changed: 'conflict', 'write-failed': 'other' },
    ...unknown
  },
  description:
    'Links a check to the source files it is essential for: "covers" replaces its list, and an empty one removes it. A ' +
    'path from the project folder; * stands for any characters, ** also for folders, and a folder means everything in it. ' +
    'It only informs: nothing is skipped or blocked, and the approval of the check stays. checks.coverage shows the effect. ' +
    'not-found: there is no file for this name. value: a path does not fit. yaml, field, choice, event, script, document, check, group, cycle, ' +
    `project: the check was not valid before. changed: it changed meanwhile, try again. ${OWN_ONLY}${WRITE_FAILED}${UNREADABLE}`,
  example: { name: 'lint', covers: ['src/shared/checks/**'] }
})

const MOST_FILES = 500
const checksCoverage = defineOperation({
  ...read,
  id: 'checks.coverage',
  input: v.strictObject(place),
  output: v.strictObject({
    pull: v.string(),
    /** Checks, die zu einer geänderten Datei passen, mit genau diesen Dateien. */
    checks: v.array(
      v.strictObject({
        name: v.string(),
        title: v.string(),
        required: v.boolean(),
        pull: v.optional(v.string()),
        files: v.array(v.string())
      })
    ),
    uncovered: v.array(v.string()),
    /** Wie viele Dateien geändert sind; gelöschte und die Akten unter `.minimap/` zählen nicht. */
    total: v.number()
  }),
  reasons: { ...unreadable, 'no-diff': 'absent' },
  description:
    'Which checks are essential for the files a pull request changes, by their "covers", and which changed files have none ' +
    '("uncovered"). Without "pull" it is the one whose branch is checked out in your folder. Counts committed changes since ' +
    `its base branch, without deleted files and .minimap/; each list has at most ${MOST_FILES} files, "total" counts all. Close a gap with ` +
    'checks.link, or with a check of its own (checks.save with "pull"). It is a hint, not a verdict: tests or docs may well ' +
    `need no check. no-diff: Git cannot compare it with its base branch here. ${PLACE}${UNREADABLE}`,
  example: { pull: 'pr-csv' }
})

const checksInspect = defineOperation({
  ...read,
  id: 'checks.inspect',
  input: named,
  output: v.strictObject({ ...checkFields, approved: v.boolean(), missing: v.array(v.string()) }),
  reasons: { ...planReasons, ...unknown, ...elsewhere },
  description:
    'One check and whether it may run: "approved" is true once the human allowed exactly this content (YAML and ' +
    'script, for a group also those of its checks) on this computer; "missing" names the checks whose content is not ' +
    'allowed yet. Any change needs a new approval, and only the human gives it; workflows.request-grant asks for it. ' +
    `${NO_CHECK}${ELSEWHERE}${UNREADABLE}changed: the check changed while it was read, ask again. denied, profile, target, ` +
    'sensitive: as in workflows.effect-plan.',
  example: { name: 'lint' }
})

const checksRun = defineOperation({
  ...change,
  id: 'checks.run',
  idempotent: false,
  input: named,
  output: v.strictObject({ run: runKey, worktree: v.optional(v.string()) }),
  reasons: { ...startReasons, ...unknown, ...elsewhere, document: 'other' },
  description:
    'Runs a check or a group in your folder ("worktree" as in checks.list; the answer names it unless it is the folder of ' +
    'the environment) as it is now, uncommitted changes included, and answers ' +
    'at once with the id of the run; read the result with checks.results. It approves nothing: denied means that the ' +
    'human has not allowed this content yet (checks.inspect says which), and nothing starts; ask for it with ' +
    'workflows.request-grant and the "workflow" of checks.inspect. ' +
    `${NO_CHECK}${ELSEWHERE}${UNREADABLE}document: a human reads and accepts it at the pull request, nothing runs. changed: the check changed meanwhile, ask again. Other reasons: as in workflows.start.`,
  example: { name: 'lint' }
})

const checksCancel = defineOperation({
  ...change,
  id: 'checks.cancel',
  input: run,
  output: run,
  reasons: { ...steerReasons, ...unknown },
  description:
    'Cancels a run of a check for good, with the checks it called; a script that already works is asked to end. "run" ' +
    'comes from checks.run or checks.results. not-found: no run of a check has this id. conflict: the run moved on, ' +
    'try again. invalid-transition: it is already over. Other reasons: as in workflows.cancel.',
  example: { run: '3f0c1d2e-0000-4000-8000-000000000000' }
})

const checksResults = defineOperation({
  ...read,
  id: 'checks.results',
  input: v.strictObject({
    name: v.optional(runKey),
    run: v.optional(runKey),
    ...place,
    limit: v.optional(v.pipe(v.number(), v.safeInteger(), v.minValue(1), v.maxValue(RESULT_ROWS)))
  }),
  output: v.strictObject({
    results: v.array(
      v.strictObject({
        run: v.string(),
        name: v.string(),
        title: v.string(),
        version: v.optional(v.string()),
        /** Ob der Check heute noch genau diesen Inhalt hat. */
        current: v.boolean(),
        state: v.picklist(CHECK_STATES),
        exitCode: v.optional(v.number()),
        /** Eine Sichtprüfung: Ein Mensch entschied oder muss noch entscheiden. */
        manual: v.optional(v.literal(true)),
        /** Was er dazu schrieb. */
        note: v.optional(v.string()),
        blockedBy: v.optional(holdReasonSchema),
        startedAt: v.number(),
        endedAt: v.optional(v.number()),
        /** Ohne `waitedMs`, die Zeit, in der er auf etwas wartete. */
        durationMs: v.number(),
        waitedMs: v.number(),
        /** Den Pull Request nennt nur ein automatischer Start; `uncommitted`: Der Ordner hatte auch andere Änderungen. */
        pull: v.optional(v.string()),
        commit: v.optional(v.string()),
        uncommitted: v.optional(v.literal(true)),
        /** Der Worktree, in dem er lief, wenn es nicht der Ordner der Umgebung war. */
        worktree: v.optional(v.string()),
        /** Der Lauf der Gruppe, die ihn aufrief. */
        calledBy: v.optional(v.string()),
        steps: v.optional(
          v.array(
            v.strictObject({
              name: v.string(),
              state: v.picklist(STEP_STATES),
              durationMs: v.optional(v.number()),
              /** Der Lauf dieses Checks, solange ihn das Journal unter den letzten hundert nennt. */
              run: v.optional(v.string())
            })
          )
        ),
        output: v.optional(v.string()),
        shortened: v.optional(v.boolean())
      })
    )
  }),
  reasons: { ...unknown, corrupt: startReasons.corrupt, sensitive: planReasons.sensitive },
  description:
    'Results of checks, newest first: "state" is running, held (it or a check it called waits; "blockedBy" says why), passed, failed (the ' +
    'script ended with another code than 0), cancelled or broken (it never came to a result). A finished run has exactly one result, passed or failed, and keeps it; ' +
    'run again for a new one. "manual" marks a check that a human decides: held means it waits for them, and no ' +
    'operation lets an agent answer; "note" is what they wrote. "name" keeps one check, ' +
    '"run" one run; only with "run" the answer has "output", the end of what the script printed. For a group "steps" ' +
    'lists its checks in order; after a failed one the rest is not-run, and "run" is the run of each, to read its output. "commit" says what was checked, "uncommitted" that the folder also had changes that are not in it; "pull" is the pull request that started the run. "durationMs" leaves out "waitedMs". "current" is false if the check has changed ' +
    `since. "limit": 1 to ${RESULT_ROWS}, default ${RESULT_ROWS / 2}. not-found: no run of a check has this id. corrupt, sensitive: the ` +
    `journal of the runs cannot be read. ${UNREADABLE}`,
  example: { name: 'lint', limit: 5 }
})

const DAYS = 365
const MOST_HISTORY = 100
const optionalMs = v.optional(v.number())
export const checksMetrics = defineOperation({
  ...read,
  id: 'checks.metrics',
  input: v.strictObject({
    name: v.optional(runKey),
    days: v.optional(v.pipe(v.number(), v.safeInteger(), v.minValue(1), v.maxValue(DAYS)))
  }),
  output: v.strictObject({
    checks: v.array(
      v.strictObject({
        name: v.string(),
        /** Fehlt, wenn es den Check nicht mehr gibt. */
        title: v.optional(v.string()),
        runs: v.number(),
        passed: v.number(),
        failed: v.number(),
        cancelled: v.number(),
        broken: v.number(),
        failedShare: v.optional(v.number()),
        lastMs: optionalMs,
        typicalMs: optionalMs,
        longestMs: optionalMs,
        slowerSince: v.optional(v.string()),
        parts: v.optional(
          v.array(v.strictObject({ name: v.string(), title: v.optional(v.string()), typicalMs: v.number() }))
        ),
        history: v.optional(
          v.array(
            v.strictObject({
              run: v.string(),
              startedAt: v.number(),
              durationMs: v.number(),
              waitedMs: v.number(),
              state: v.picklist(MEASURED_STATES),
              commit: v.optional(v.string()),
              manual: v.optional(v.literal(true)),
              uncommitted: v.optional(v.literal(true))
            })
          )
        )
      })
    )
  }),
  reasons: { unavailable: planReasons.unavailable },
  description:
    'How long checks take on this computer, from every finished run of the last "days" (1 to 365, default 30), also of ' +
    'runs that checks.results no longer lists. "typicalMs" is the median and "longestMs" the maximum of the passed ' +
    'runs only; "lastMs" is the last passed or failed run. "cancelled" and "broken" runs (no result, for example the ' +
    'time limit) count separately; "failedShare" (0 to 1) leaves them out. "title" is missing once the check is gone. Waiting never counts as duration. "slowerSince" names the commit from which the ' +
    `check takes clearly longer. With "name" only this check, with "history" (at most the last ${MOST_HISTORY} runs, oldest ` +
    'first) and, for a group, "parts": the typical duration of each check in it. unavailable: the measurements cannot be read.',
  example: { name: 'lint', days: 30 }
})

export const checkOperations = [
  checksList,
  checksInspect,
  checksSource,
  checksSave,
  checksRemove,
  checksLink,
  checksCoverage,
  checksRun,
  checksCancel,
  checksResults,
  checksMetrics
] as const
