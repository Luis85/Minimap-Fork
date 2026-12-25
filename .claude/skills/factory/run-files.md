# Run files

The state of a run lives in small JSON files, not in messages. **One file, one writer, one branch**, so nobody waits and nothing collides. `npm run leitstand -- zeigen` reads them all and computes the overview; `pruefen` names every broken field.

`lauf.json` belongs to the Art-Director, on the branch `factory/<undertaking>/art-director`, committed and pushed after every change. `npm run leitstand -- neu <file>` creates it, the other commands change it (`hilfe`). Beside it lies `absprache.md`: releases, stops, cost limit, push targets and test bench as agreed, and the filled-in prompt of every department.

```json
{
  "title": "Kasse umbauen",
  "goal": "Bestellungen laufen auch ohne Netz weiter.",
  "page": "<address of the control room>",
  "summary": {
    "updated": "2026-01-05T10:30:00Z",
    "headline": "Die Kasse läuft ohne Netz, es fehlt der Bondruck.",
    "where": ["Der erste von vier Meilensteinen ist gebaut: 12 von 40 Tickets."],
    "stuck": ["Der Drucker meldet Fehler zu spät. In Arbeit."]
  },
  "strands": [
    {
      "id": "kasse",
      "title": "Kasse (#12)",
      "benefit": "Verkaufen geht immer.",
      "milestones": [
        { "title": "1 · Ohne Netz bestellen", "tickets": ["kasse/04", "kasse/05"], "total": 2, "built": 2, "proven": 1, "delivered": 0 }
      ]
    }
  ],
  "cost": { "usd": 120, "note": "Verbrauch bisher zu Listenpreisen" },
  "recent": ["Bestellen ohne Netz ist fertig."],
  "stand": "origin/pr-12/stand",
  "main": "origin/main",
  "staleHours": 2,
  "maxUnreviewed": 4,
  "departments": [
    { "id": "bau", "title": "Bau", "branch": "origin/factory/kasse/bau", "file": ".scratch/kasse/factory/bau.json" }
  ],
  "packages": [{ "id": "offline", "title": "Bestellen ohne Netz", "benefit": "Die Kasse nimmt weiter an." }],
  "questions": [
    {
      "id": "dauer",
      "short": "Wie lange Bestellungen bleiben",
      "text": "Wie lange bleiben Bestellungen auf dem Gerät?",
      "recommendation": "30 Tage",
      "why": "Länger braucht mehr Platz.",
      "blocks": "zwei Tickets im nächsten Meilenstein"
    }
  ]
}
```

- `strands` holds **every** milestone of the whole undertaking, also those not begun. Name all `tickets` of a milestone and `zaehlen` computes its numbers: `stage: build` on `stand` is built, `verify` is proven, closed on `main` is delivered; tickets a package reports as merged are built. Without `tickets` set the numbers yourself.
- `cost` is the sum of `usage.cost_usd` from `get_session` over all departments.
- A question with `blocks` turns the state to „Braucht dich“; without one an open P0 turns it to „Hakt“, else it reads „Läuft“.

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

`progress` is optional: `{ "M1": { "built": 17, "proven": 2 } }` for the strand whose `id` is the department's, milestones in order. It wins over the numbers in `lauf.json`. A broken part of the file becomes a warning on the page, the rest still counts.

`state`: `arbeitet`, `wartet`, `angehalten`, `fertig`. `doing` is one sentence the user understands.

`questions`: `{ id, short, text, recommendation, why, blocks, answer }`, only what the user must decide, in the words the user should read. Change the `id` when the question changes; the same `id` in two files is one question, worded by the Art-Director. The Art-Director passes the answer on; whoever owns the file writes it into `answer` and pushes. Until then the question stays under „Wartet auf dich“.

Each department writes only its part of a package. The parts are joined by `id`:

| Department | Writes |
| --- | --- |
| Art-Director | `summary`, `strands`, `cost`, `recent`, `departments`; `title` and `benefit` of a package |
| Build | `started` |
| Merge | `tickets` with every merge in order from the first one on (the `tickets` argument of `factory-review`); `commit` only once every ticket of the package is merged: its last merge, fixes included |
| Review | `review: { "verdict": "frei" or "hält", "commit" }`; findings `{ id, package, severity, title, files, owner, decision }` with `owner` = id of a department and `package` = id of exactly one package; a finding that hits several is written once for each, every time with its own `id` (`K9-offline`, `K9-kasse`), because equal ids overwrite each other. `checks`: result per checked commit of `stand` |
| Whoever owns a finding | `findings: [{ id, state, branch, commit }]` with `state` `offen`, `in Arbeit` or `geliefert`; only review sets `erledigt` |
| Release readiness | `release: { "commit", "product", "ux", "architecture" }`, each `frei` or `nicht frei`; `delivered`. Both commits repeat the package's own `commit`, never the head of `stand`; the cut they were judged on stands in `cut`. Set `delivered` for every package in a cut that reached the pull request or that the user confirmed as transferred |

When two files state the same field, the department later in `departments` wins; put review behind build, merge and improvement, release readiness last.

The stage follows: `geplant` → `im Bau` → `gebaut` (merged) → `geprüft` (verdict „frei“ for this commit, no open P0 or P1) → `freigegeben` (all three releases for this commit) → `übertragen`. A fix merged later makes the old verdict stale by itself.

Update your file when a stage, an owner or your work changes, and before you end a turn: commit, push, no pull request. Fetch before you begin anything; what someone else owns there is not yours. No secrets, no transcript text.

## What the user clicks

The control room keeps orders in the database of its artifact, readable and writable by the owner alone:

| Document | Content |
| --- | --- |
| `answers/<question id>` | `{ question, choice: "empfehlung" or "eigene", text, recommendation, at }` |
| `steuerung/tempo` | `{ value: "weiter", "abschliessen" or "anhalten", text, at }` |
| `nachrichten/<time>` | `{ text, at }` |

`npm run leitstand -- antworten` enters the answers that fit the question as it stands and prints the receipts (`gelesen`, `ergebnis`) the page shows. `abschliessen`: no new packages, what is begun ends. `anhalten`: every department pushes its state and ends its turn.
