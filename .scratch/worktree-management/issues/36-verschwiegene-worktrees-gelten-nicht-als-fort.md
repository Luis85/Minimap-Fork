---
stage: verify
---

# 36: Ein Worktree, den Git verschweigt, gilt nicht als fort

**What to build:** Kann Git den Eintrag eines Worktrees nicht lesen, fehlt er in `git worktree list`, und der Befehl meldet trotzdem Erfolg. Minimap merkt das und trifft keine Entscheidung mehr, die Dateien, Branches oder Einträge ändert, aus dem bloßen Fehlen in der Liste.

**Type:** bug

**Status:** ready-for-agent

Fund von Codex 2 (27. Dezember 2026) bei den Akten der Pull Requests, von der Leitung für alle Schreibentscheidungen zugeordnet.

Git legt je Worktree einen Ordner unter `<Git-Ordner>/worktrees/` an und überspringt ihn still, wenn sich darin `gitdir` nicht lesen lässt, etwa ohne Rechte oder solange ein anderes Programm die Datei hält. Vollständig ist eine Liste nur, wenn jeder dieser Ordner entweder in ihr steht oder sicher kein Worktree mehr ist.

Stellen, die heute aus dem Fehlen schließen: `src/main/git/squash-branch.ts` (Branch nirgends ausgecheckt, also löschen), `timed-out-removal.ts` und `worktree-cleanup.ts` (nach `prune` nicht mehr da, also entfernt; dazu, was `prune` selbst entfernt), `worktree-watch.ts` (Gedächtnis `keepOnly`, Meldung „ist fort“ für den Autopiloten), `new-worktree.ts` (`listedNow`), `ticket-worktree.ts`, `src/main/adapters/git-cli/pr-local.ts` und `personal.ts` (Branch nirgends ausgecheckt), `src/main/workflows/git/pull-workspace.ts` (`null`: nirgends).

## Abnahmekriterien

- [x] Eine Stelle im Hauptprozess sagt, ob die Liste vollständig ist. Lässt sich das nicht feststellen, gilt sie als unvollständig, ebenso, wenn Git einen Worktree ohne seinen Branch nennt, weil `HEAD` dort nicht lesbar ist. Ein leerer oder verwaister Ordner unter `worktrees/`, der sicher kein `gitdir` hat, macht sie nicht unvollständig.
  - Prüfung: critical · Test mit echten Dateien: lesbar, `gitdir` fehlt, `gitdir` nicht lesbar, Ordner nicht lesbar · manual
  - Beleg: test · npx vitest run worktree-completeness: lesbar, `gitdir` fehlt, leer oder nicht lesbar (ein Ordner an seiner Stelle), Ordner nicht lesbar (Port mit Fehlern, als root gelten Rechte nicht), von einem Worktree aus, nackt und getrennt; 9 bestanden · 0b17a2a7b
  - Beleg: test · npx vitest run worktree-watch.hidden work-begun: Scheitert die Liste selbst (Zeitlimit, Abbruch, unlesbar, Fehler im Repository), ist offen, welche es gibt; bestanden, 5 Fälle scheitern ohne die Änderung · 6925af40f
  - Beleg: test · npx vitest run worktree-completeness hidden-branch-actions, echtes Git 2.56.1: `HEAD` kaputt, fehlt oder ein Ordner; ein Branch ohne Commit und ein losgelöster Commit sind keine Lücke; 6 Fälle scheitern ohne die Änderung · 79ce0e410
- [x] Ist die Liste unvollständig, löscht Minimap keinen Branch, führt kein `git worktree prune` aus, meldet keinen Worktree als entfernt und vergisst nichts über ihn. Die Aktion endet mit einem vorhandenen Grund.
  - Prüfung: critical · Test je Stelle aus der Liste oben · manual
  - Beleg: test · npx vitest run hidden worktrees/events work-begun: echtes Git mit verschwiegenem Eintrag für `branch -d`, Squash, `prune`, „Erneut versuchen“, Abbrechen, Verwerfen, dazu Beobachter und `worktrees.removed`; bestanden, 24 Fälle scheitern, wenn die Prüfung immer „vollständig“ sagt · 0b17a2a7b
  - Beleg: test · npx vitest run hidden-branch-actions worktree-memory worktree-watch.hidden: echtes Git, Git-Leiste mit `branch -d`, `branch -D` und `switch`; entfernt, neu angelegt und verschwiegen; bestanden, 6 und 2 Fälle scheitern ohne die Änderung · 6925af40f
- [x] Ist die Liste unvollständig, gilt ein Branch nicht als „nirgends ausgecheckt“: Commits, Merges und Arbeitsordner für Pull Requests und Workflows lehnen ab, statt an anderer Stelle zu schreiben. Steht der gesuchte Worktree in der Liste, geht alles weiter.
  - Prüfung: critical · Test je Stelle · manual
  - Beleg: test · npx vitest run hidden pull-workspace: vorhandener Branch, Worktree des Tickets, lokaler Merge, persönliche Kopie und Arbeitsordner eines Laufs lehnen ab; steht der gesuchte in der Liste, geht es weiter · 0b17a2a7b
- [x] Anzeigen und Lesen arbeiten mit dem weiter, was Git nennt.
  - Prüfung: standard · Test des Beobachters mit unvollständiger Liste · manual
  - Beleg: test · npx vitest run worktree-watch.hidden: `viewsOf` und Fenster zeigen den genannten weiter; ein Pull Request lässt sich weiter ansehen (pull-requests/hidden-worktree) · 0b17a2a7b

## Comments

- 2026-12-27: Angelegt. `src/main/git/native-folders.ts`, `realPath` und `src/main/pull-requests/` bearbeitet Codex 2 mit dateien/99 und den Akten; dort hier nichts ändern. Dass eingeschränkte Listen über `copies` und `lockedBranches` fremde Ordner verraten können, ist ein eigener Befund und gehört nicht hierher.
- 2026-12-27: Gebaut. Die eine Stelle ist `everyWorktreeListed` (`src/shared/git/worktree-completeness.ts`). Sie vergleicht jeden Ordner unter `worktrees/` mit einer Zeile der Liste, nicht nur, ob er jetzt lesbar ist: Eine Datei kann nur während `git worktree list` gesperrt gewesen sein. Über die Liste oben hinaus fragen auch: `branch -d` nach dem Aufräumen und `branch -D` beim Verwerfen (Git übersieht den Worktree dort selbst), das Auschecken eines vorhandenen Branches (`createWorktree`), `worktrees.removed` und `workBegun` (sonst dürfte ein Agent den Auftrag noch festhalten, obwohl die Arbeit im verschwiegenen Worktree liegt).
- 2026-12-27: Geprüft und ohne Änderung: Der Autopilot (`gone`, `unlistedWorktrees`) schließt nur aus `ticketWorktree`, das jetzt `git-unavailable` sagt. `remote-claims.ts` liest keine Worktrees. Sessions gelten nur nach `markRemoved` als „Worktree entfernt“; damit sie nicht aus der Umgebung fallen und ein Lauf „hängengeblieben“ heißt, behält der Beobachter den Ordner eines verschwiegenen Worktrees in `rootsOf`. Nach einem Neustart der App kennt er ihn erst wieder, wenn Git ihn nennt; das Gedächtnis bleibt.
- 2026-12-27: Zeitpunkt: Entsteht zwischen Liste und Prüfung ein Worktree, gilt die Liste als unvollständig. `ticketWorktree` sieht dann einmal neu nach, damit zwei Starts zugleich keinen Fehlstart ergeben; der Beobachter mit dem nächsten Blick; eine Aktion am Fenster lehnt einmal ab. Der Beobachter liest Dateien nur, wenn ein bekannter Worktree fehlt.
- 2026-12-27: Grenzen: Bleibt ein Eintrag dauerhaft unlesbar, lehnen diese Aktionen in dem Repository ab, bis jemand ihn repariert oder selbst `git worktree prune` ausführt; die Gründe (`git`, `branch-kept`, `busy`, `unavailable`, `worktree-missing`) nennen den Eintrag nicht. `worktrees.removed` für andere Worktrees kommt so lange auch nicht. Commits in einem verschwiegenen Worktree melden `git.head-moved` nicht nach. Zwischen Prüfung und Befehl bleibt ein kurzer Moment, den Git nicht absichert.
- 2026-12-27: `tsconfig.web.json` nimmt `tests/support/pull-request-world.ts` aus wie die übrigen Helfer nur für den Hauptprozess; geprüft wird sie weiter mit dessen Tests.
- 2026-12-27: Nicht geprüft: macOS und Windows, E2E, die App selbst.
- 2026-12-27: **Frage** (beantwortet, siehe unten)**:** Ist statt `gitdir` die Datei `HEAD` eines Worktrees nicht lesbar, nennt Git ihn, aber ohne Branch und mit einem Commit aus Nullen (geprüft mit Git 2.43); `branch -d` löschte dabei seinen Branch. Soll auch das als unvollständig gelten? Empfehlung: ja, eine Bedingung mehr in `everyWorktreeListed` (kein Branch, nicht nackt, Commit nur Nullen). Nicht gebaut, weil das Ticket Vollständigkeit nur über `gitdir` beschreibt.
- 2026-12-27: Nach der unabhängigen Prüfung behoben. **Git-Leiste:** `switch` und `delete-branch` (auch mit `force`) lehnen mit `refused` ab, solange Git einen Worktree verschweigt oder sich das nicht feststellen lässt (`src/main/git/every-worktree.ts`); vorher löschte die Leiste den Branch eines verschwiegenen Worktrees oder checkte ihn ein zweites Mal aus. **Gedächtnis:** Entsteht am Ort eines entfernten Worktrees ohne Minimap ein neuer, gilt er als bekannt, sobald Git ihn nennt; verschwiegen meldet der Beobachter ihn nicht mehr als fort. Die Marke `removed` bleibt bis zur nächsten vollständigen Liste stehen, weil ein Blick auch vor dem Entfernen begonnen haben kann. **`workBegun`:** Scheitert `git worktree list` selbst, ist offen, ob die Arbeit begann. Nachbarstelle: Auch `linkedFolders` gab dann eine leere Liste; `workBegun` fragt jetzt nur noch einmal, über `everyLinkedFolder` (ersetzt `hidesWorktrees`).
- 2026-12-27: Geprüft und ohne Änderung: Neuer Branch, `track` und Umbenennen legen nur einen freien Namen an; Git lehnt einen vorhandenen auch neben einem verschwiegenen Worktree ab. Grenze: Wer in seiner Git-Konfiguration `rebase.updateRefs` oder eine Refspec auf lokale Branches einträgt, dessen Pull oder Fetch in der Leiste bewegt auch andere Branches; Git schützt dabei nur die Worktrees, die es nennt.
- 2026-12-27: Zu den Belegen: Drei Fälle in `hidden-worktree.real-git` (Anlegen) brauchen Git ab 2.45. Hier läuft 2.43; sie bestanden nur mit einer dafür kurz gesenkten Mindestversion, die nicht im Commit steht.
- 2026-12-27: **Unlesbare `HEAD`** gilt jetzt auch als unvollständig (von der Leitung entschieden: Minimap löscht im Zweifel keinen Branch), `hidesBranch` in `worktree-completeness.ts`. Mit Git 2.56.1 nachgestellt: Bei gesperrter, kaputter, leerer, fehlender oder durch einen Ordner ersetzter `HEAD` löschte `git branch -d` den Branch. In derselben Umgebung bestehen auch die drei Fälle zum Anlegen, die Git ab 2.45 brauchen.
