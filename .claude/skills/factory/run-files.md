# Run files

The state of a run lives in small JSON files, not in messages. **One file, one writer, one branch**, so nobody waits and nothing collides. `leitstand.mjs` reads them all and computes the overview; nobody maintains the overview by hand.

`lauf.json` belongs to the Art-Director, on the branch `factory/<undertaking>/art-director`, committed and pushed after every change like any run file. Beside it lies `absprache.md`: releases, stops, cost limit, push targets and test bench as agreed, and the filled-in prompt of every department.

```json
{
  "title": "Kasse umbauen",
  "goal": "Bestellungen laufen auch ohne Netz weiter.",
  "milestone": "M1 von 4",
  "stand": "origin/pr-12/stand",
  "main": "origin/main",
  "staleHours": 2,
  "maxUnreviewed": 4,
  "departments": [
    { "id": "bau", "title": "Bau", "branch": "origin/factory/kasse/bau", "file": ".scratch/kasse/factory/bau.json" }
  ],
  "packages": [{ "id": "offline", "title": "Bestellen ohne Netz", "benefit": "Die Kasse nimmt weiter an." }],
  "questions": [{ "text": "Wie lange bleiben Bestellungen auf dem Gerät?", "recommendation": "30 Tage", "since": "2026-01-05" }]
}
```

A department without `branch` carries the fields of its file right in `lauf.json`; the Art-Director then keeps them, for sessions started before this scheme.

A department's file, on the branch `factory/<undertaking>/<department>`:

```json
{
  "updated": "2026-01-05T10:30:00Z",
  "state": "arbeitet",
  "doing": "baut das Bestellen ohne Netz",
  "session": "https://claude.ai/code/session_…",
  "packages": [{ "id": "offline", "started": true, "commit": "<merge commit>", "tickets": [{ "id": "kasse/04", "file": ".scratch/kasse/issues/04-offline.md", "merges": ["<merge commit>"] }] }],
  "findings": [],
  "questions": []
}
```

`state`: `arbeitet`, `wartet`, `angehalten`, `fertig`. `doing` is one sentence the user understands.

`questions`: `{ text, recommendation, since, answer }`, only what the user must decide. The Art-Director passes the answer on; whoever owns the file writes it into `answer` and pushes. Until then the question stays under „Wartet auf dich“.

Each department writes only its part of a package. The parts are joined by `id`:

| Department | Writes |
| --- | --- |
| Art-Director | `title`, `benefit` of a package; `departments` |
| Build | `started`; `tickets` with every merge in order from the first one on (the `tickets` argument of `factory-review`); `commit` only once every ticket of the package is merged: its last merge, fixes included |
| Review | `review: { "verdict": "frei" or "hält", "commit" }`; findings `{ id, package, severity, title, files, owner, decision }` with `owner` = id of a department and `package` = id of exactly one package; a finding that hits several is written once for each, every time with its own `id` (`K9-offline`, `K9-kasse`), because equal ids overwrite each other. `checks`: result per checked commit of `stand` |
| Whoever owns a finding | `findings: [{ id, state, branch, commit }]` with `state` `offen`, `in Arbeit` or `geliefert`; only review sets `erledigt` |
| Release readiness | `release: { "commit", "product", "ux", "architecture" }`, each `frei` or `nicht frei`; `delivered`. Both commits repeat the package's own `commit`, never the head of `stand`; the cut they were judged on stands in `cut`. Set `delivered` for every package in a cut that reached the pull request or that the user confirmed as transferred |

When two files state the same field, the department later in `departments` wins; put review behind improvement and build, release readiness last.

The stage follows: `geplant` → `im Bau` → `gebaut` (merged) → `geprüft` (verdict „frei“ for this commit, no open P0 or P1) → `freigegeben` (all three releases for this commit) → `übertragen`. A fix merged later makes the old verdict stale by itself.

Update your file when a stage, an owner or your work changes, and before you end a turn: commit, push, no pull request. Fetch before you begin anything; what someone else owns there is not yours. No secrets, no transcript text.
