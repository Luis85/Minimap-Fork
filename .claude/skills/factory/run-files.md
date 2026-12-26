# Run files

The state of a run lives in small JSON files: **one file, one writer, one branch.**

`npm run leitstand -- zeigen` computes the overview from them, `pruefen` names broken fields, contradictions, ways out. Schema: `scripts/leitstand/schema.ts`; numbers, quota and thresholds: `docs/howto/leitstand.md`.

They name sessions and cost, so they never enter `stand` or a pull request: history keeps them. No secrets, no transcripts.

## Art-Director

`lauf.json` on `factory/<undertaking>/art-director`, committed and pushed after every change; `absprache.md` lies beside it. `npm run leitstand -- neu <file>` creates it, the other commands change it.

```json
{
  "title": "Kasse umbauen",
  "goal": "Bestellen ohne Netz.",
  "summary": {
    "updated": "2026-01-05T10:30:00Z",
    "headline": "Es fehlt nur der Bondruck.",
    "where": ["Bestellen geht ohne Netz."],
    "stuck": ["Der Drucker hängt. In Arbeit."]
  },
  "pace": "weiter",
  "strands": [
    {
      "id": "kasse",
      "title": "Kasse (#12)",
      "benefit": "Immer verkaufen.",
      "stand": "origin/pr-12/stand",
      "metrics": { "next": "drei danach" },
      "milestones": [
        { "title": "1 · Bestellen", "tickets": ["kasse/04", "kasse/05"] },
        { "title": "2 · Drucken", "tickets": ["kasse/06"], "stand": "origin/pr-12/stand-m2" }
      ]
    }
  ],
  "recent": ["Bestellen ist fertig."],
  "stand": "origin/pr-12/stand",
  "main": "origin/main",
  "staleHours": 2,
  "maxUnreviewed": 4,
  "quotaLimit": 85,
  "departments": [
    { "id": "bau", "title": "Bau", "branch": "origin/factory/kasse/bau", "file": ".scratch/kasse/factory/bau.json" }
  ],
  "packages": [{ "id": "offline", "title": "Bestellen ohne Netz", "benefit": "Die Kasse nimmt an." }],
  "questions": []
}
```

- `summary`, `recent`: plain sentences; `stuck` also what is done.
- `strands` holds **every** milestone of the undertaking, also those not begun, each with its `tickets` and the branch they are built on (`stand`; else the strand's, then the run's). `zaehlen` computes the counts and `builtAt`; `next` is yours: what frees more.
- `main`: `main` of the target repository; in a fork `ziel/main`.
- `processLimits` changes thresholds of the process block for this run. It is computed from the commits of all run files: commit at every change.
- Only a command writes `quota` (`kontingent`) and `pace` (`antworten`; `vorhaben --tempo` if said in the chat).
- Agreed limits: `quotaLimit` (percent of the week, else 85), `costLimit` (US dollars).
- `departments`: when two files state the same field, the later wins. Order: build, merge, improvement, review, release readiness.

## Department

On `factory/<undertaking>/<department>`, in its own worktree: `git worktree add -b factory/<undertaking>/<department> <folder> origin/pr-<n>/stand`. Only this file and your notes beside it (`<department>.md`: observations with time and evidence, the look back at the end) change there, and the branch is never merged.

```json
{
  "updated": "2026-01-05T10:30:00Z",
  "state": "arbeitet",
  "doing": "baut das Bestellen ohne Netz",
  "session": "https://claude.ai/code/session_…",
  "packages": [
    { "id": "offline", "started": true, "tickets": [{ "id": "kasse/04", "merges": [] }] }
  ],
  "findings": [],
  "questions": [],
  "handover": ["Als Nächstes: kasse/05.", "Läuft: runId wf_… für kasse/04."]
}
```

- `state`: `arbeitet`, `wartet`, `angehalten`, `fertig`. `doing`: a plain sentence.
- `handover`: at most ten lines, for the next session; never on the page.
- `progress` (`{ "M1": { "built": 17, "proven": 2 } }`): only for a strand whose milestones name no `tickets`.
- Update when a stage, an owner or your work changes and before you end a turn. Fetch first.

## Who writes what

Each writes only its part; parts of a package join by `id`.

| Department | Writes |
| --- | --- |
| Art-Director | everything in `lauf.json` but computed fields; of a package `title`, `benefit`, planned `tickets` or `cutNote` |
| Build | `started`; `tickets` begun, with empty `merges` |
| Merge | `tickets` with every merge in order; `commit` once all are merged: the last merge, fixes included; `namedOnly`; `cut` |
| Review | `review: { verdict, commit }` with `frei` or `hält`; `cutReview`; `findings` |
| Owner of a finding | `findings: [{ id, state, branch, commit }]`, `state` `offen`, `in Arbeit` or `geliefert` |
| Release readiness | `release: { commit, product, ux, architecture }`, each `frei` or `nicht frei`; `delivered` once the package reached the pull request or the user confirmed it |

- **Commits** are full hashes; `review`, `release` and `delivered` repeat the package's `commit`, never the head of `stand`.
- **`cutNote`** (`paket --schnitt`), by hand: `ohne Ticket` (until begun) or `außerhalb` (of this cut), if tickets and commit are missing. Check at every cut; hides no P0 or P1.
- **`cutReview`:** `{ verdict, commit }` for a package partly in a cut or changed since `review`. **`namedOnly`:** commits naming a ticket without building it.
- **Code in no package** fails a cut: enter its merge or ticket, or review frees the whole cut as package `schnitt-m<n>`.
- **`cut`:** `{ milestone, commit, state }`, `commit` only after `schnitt` passed; `state` in plain words.
- **Findings:** `{ id, package, severity, title, owner, rule, state }`, `decision` if taken. `severity` is `P0` to `P3`, `owner` a department's id, `rule` the broken rule, short. One finding, one `package`, one `id`; hits it several, one for each. Only review sets `erledigt`, with the fixing `commit` (a cut without it still has the finding), and `inMain` (ticket of a bug already on `main`; needs `inMainFindings: "Hinweis"` in `lauf.json`); an owner leaves `title` and `severity` out.
- **Stages** follow: `geplant` → `im Bau` → `gebaut` (merged) → `geprüft` („frei“ for this commit, no open P0 or P1) → `freigegeben` (three releases for this commit) → `übertragen`. A later fix makes the old verdict stale by itself.

Other papers: findings and check results in full under `.scratch/<area>/reviews/` on `pr-<n>/reviews` (review); the build report `.scratch/<area>/reviews/baubericht.md` on `stand` (Art-Director creates it, then merge).

## Questions

`{ id, short, text, recommendation, why, blocks, answer }`, only what the user must decide and never what needs the chat (rights, push targets, extra spending, gates, marking ready, merging), in the words the user should read. The department gives the `id`; a changed question gets a new one. `blocks` names the tickets that wait. If the Art-Director rewords it, the department's text goes into `asks` (`frage --wortlaut`). For the user it is answered at once; the file's owner writes `answer` and pushes, `pruefen` reminds.

## Clicks

`answers/<question id>`, `steuerung/tempo` and `nachrichten/<time>` lie in the database of the page, readable and writable by the owner alone. `antworten` enters what fits the question as it stands and never replaces a different answer already entered.
