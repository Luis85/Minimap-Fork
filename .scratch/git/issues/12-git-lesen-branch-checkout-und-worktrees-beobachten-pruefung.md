---
stage: verify
---

# 12: Git lesen: Branch, Checkout und Worktrees beobachten, Prüfung lesen

**What to build:** Ein Aufrufer beobachtet Branch, Checkout und Worktrees einer Umgebung als Strom und liest Einzelheiten, Diffs und Commits eines Worktrees, den Prüfstand der Dateien eines Tickets, die zugelassenen Befehle der Einrichtung und die Vorschau auf Aufräumen und verwaiste Einträge, ohne Fenster.

**Type:** task

**Blocked by:** agenten-zugriff/54, agenten-zugriff/38, workflow-board/68, 08

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 9 · Entscheidungen 76, 122, 146, 97, 107, 267, 278

**Anforderungen:** A2, A4, A5

Einträge (13): `git.fileReview`, `git.worktreeText`, `git.reviewDiff`, `git.worktreeDetails`, `git.markdownHead`, `git.watchBranch`, `git.watchCheckout`, `git.watchWorktrees`, `git.worktreeDiff`, `git.setupApproval`, `worktrees.worktreeCommit`, `worktrees.cleanUpPreview`, `worktrees.removeEntriesPreview`. Einordnung je Eintrag: [Tabelle](../../architecture/research/einordnung/a-git.md), Gruppe G2. Präfix der Operationen: `git.*` (E146). Die Kanäle von `worktrees` heißen im Vertrag weiter `git.…`.

## Abnahmekriterien

- [x] Jeder Eintrag der Gruppe ist eine Operation des Katalogs mit Wirkung, Stufe und Antwortform aus der Tabelle, oder er fällt auf die dort genannte Operation. Die Route des Fensters ruft denselben Handler durch das Tor; die CLI liefert gegen einen Kern ohne Fenster dasselbe Ergebnis.
  - Prüfung: standard · Test je Operation: ein Handler, Fenster und CLI, gleiche Antwort · manual
  - Beleg: test · `git-worktree-parity.test.ts`: je Operation Fenster und CLI gleich; `serve-core.git-worktrees.test.ts`: dieselben über die CLI gegen den Kern ohne Fenster · 63f89a36
  - Beleg: test · `routes/git-look-ups.test.ts`, `routes/git.test.ts`: Die Einträge des Fensters antworten durch das Tor wie vorher · 63f89a36
- [x] Vor dem Bau ist je Eintrag am Dienst bestätigt, dass Einordnung und Stufe der Tabelle stimmen. Jede Abweichung steht mit Grund unter `## Comments`, und die Tabelle ist nachgeführt.
  - Prüfung: critical · Kommentar im Ticket; geänderte Zeilen der Tabelle im Diff · manual
  - Beleg: commit · Bestätigung je Eintrag im Ticket und in der Tabelle, vor dem Bau; eine Abweichung (`fileReview` ohne `position`) · e83e09a5
- [x] Jede Operation nimmt die Umgebung vom Aufrufer oder als Argument (agenten-zugriff/54), läuft ohne Fenster und berührt nur Daten dieses Ordners.
  - Prüfung: critical · Test im Zusammenbau ohne Fenster und mit zwei Ordnern · manual
  - Beleg: test · `serve-core.git-worktrees.test.ts`: zwei Ordner, je Token nur das eigene Repository, der Worktree des anderen `unknown-worktree`, kein Fenster · 63f89a36
- [x] Ein Aufrufer unter der Stufe der Tabelle wird mit einem geschlossenen Grund abgewiesen; keine Antwort enthält ein Geheimnis (Schlüssel, Token).
  - Prüfung: standard · Test je Art von Aufrufer und Stufe · manual
  - Beleg: test · `git-worktree-parity.test.ts`: ohne Stufe und mit „Ansicht“ `access-pending` je Operation; Schlüssel und Tokens liegen im Datenordner, den `data-folder.platform.test.ts` zu hält · 63f89a36
- [x] Was heute nur als Ereignis antwortet, antwortet als Ergebnis oder als Strom mit Momentaufnahme; ein Paar aus Beobachten und Abbestellen wird ein Strom.
  - Prüfung: standard · Test je betroffener Operation · manual
  - Beleg: test · `git-streams.test.ts` und `renderer/src/stores/git-streams.test.ts`: Momentaufnahme und Änderung statt der vier Ereignisse; das Fenster bestellt mit dem letzten Nutzer ab · 63f89a36
- [x] `git.watchBranch`, `git.watchCheckout` und `git.watchWorktrees` werden Ströme mit Momentaufnahme (heute `git.branch`, `git.checkout`, `git.worktrees` und `git.worktreeSupport`). Die Wächter gehören zur Umgebung, nicht zu einem Fenster.
  - Prüfung: critical · Test je Strom mit zwei Abonnenten; nach dem Ende der Umgebung bleibt kein Wächter · manual
  - Beleg: test · `git-streams.test.ts`: je Strom zwei Abonnenten, ein Zeitgeber; nach dem Ende der Umgebung keiner, auch wenn sie während des Öffnens schließt · 63f89a36
  - Beleg: test · `ipc/plugins/git.test.ts`: Am Haupt-Teil beendet das Schließen der Umgebung Ströme und Wächter; `checkout-follow.test.ts`: ein Wächter für Umgebung und Abonnenten · 63f89a36
  - Beleg: test · `git-streams.test.ts`: Der Strom eines Agenten rechnet aus dem Blick des Wächters, auch bei gleichen Zahlen · 0de0058e
- [x] `git.worktreeDiff` und `worktrees.worktreeCommit` nehmen Pfade und Hashes, die der Kern für diese Umgebung kennt, nicht nur solche, die er einem Fenster nannte; alles andere antwortet mit einem geschlossenen Grund. Die Meldung `git.looked` bleibt beim Fenster.
  - Prüfung: critical · Test ohne Fenster: Ein bekannter Worktree liest, ein fremder Pfad wird abgewiesen · manual
  - Beleg: test · `git-worktree-parity.test.ts`: ohne vorherige Einzelheiten liest ein bekannter Worktree, ein fremder Pfad ist `unknown-worktree`, ein fremder Hash `unlisted`; `next-look.test.ts`, `git.worktree-diff.test.ts`: `git.looked` geht nur an das Fenster · 63f89a36
  - Beleg: test · `worktree-reading.real-git.test.ts`: Umgebung im Unterordner, jede genannte Datei des Hauptordners hat ihren Diff · 0de0058e
- [x] `git.fileReview` liefert die angenommenen Dateien; die Leseposition der Ansicht (`position`) bleibt beim Fenster (E122).
  - Prüfung: standard · Test: Antwort der Operation ohne `position` · manual
  - Beleg: test · `git-worktree-parity.test.ts`: Antwort ohne `position`; `git-look-ups.test.ts`: Das Fenster bekommt sie dazu · 63f89a36
- [x] Für jeden anderen Aufrufer als `owner`, gleich mit welcher Stufe, geht jede Operation der Gruppe durch die Regel zu Minimaps Datenordner (agenten-zugriff/65; E267, E278), bezogen auf den Hauptordner. Dateien daraus fehlen in `git.worktreeDetails` und `worktrees.worktreeCommit`; `git.worktreeText`, `git.reviewDiff`, `git.markdownHead` und `git.worktreeDiff` antworten auf einen Pfad dorthin mit einem geschlossenen Grund.
  - Prüfung: critical · Regeltest aus agenten-zugriff/65: je Operation eine Zeile mit Probe · manual
  - Beleg: test · `ipc/plugins/git/data-folder.platform.test.ts` mit `git-worktree-rows.ts`: je Operation Zeilen mit Probe, über dem Datenordner, darin und mit Verweis · 63f89a36
  - Beleg: test · `worktree-reading.real-git.test.ts`: im Worktree committet, geändert, neu und umbenannt; hier mit Git 2.43 und einer Hülle ohne `--no-lazy-fetch` · 63f89a36
  - Beleg: test · `git-folders.platform.test.ts`, „git.worktree-diff“: kein Git-Ordner, gleich wie er heißt, und nichts bei einem Tausch gegen einen Verweis nach jeder Frage · f0e500bb9
  - Beleg: test · `git-folders.platform.test.ts`, „git.worktree-diff“: auch wenn der Git-Ordner selbst getauscht wird · 5f71a12371

## Comments

- 2026-12-25 (zweite Prüfung der Einordnung von #79): Letztes Kriterium neu; es folgt derselben Regel wie das letzte in 08.
- 2026-12-25 (Art-Director, E278): Letztes Kriterium auf die eine Regel umgestellt (E278). Was vorher galt und was jetzt gilt, steht in [agenten-zugriff/65](../../agenten-zugriff/issues/65-minimaps-datenordner-bleibt-fuer-alle-ausser-dem-besitzer-zu.md). Es liegt über agenten-zugriff/54 vor diesem Ticket.
- 2026-12-26 (vor dem Bau, am Dienst bestätigt): Alle dreizehn Einträge sind lesend mit Stufe `see`, wie die Tabelle sagt. Eine Abweichung: `git.fileReview` antwortet als Operation ohne `position`; Grund ist E122, die Leseposition gehört der Ansicht. `git.watchWorktrees` fasst zwei Ereignisse (`git.worktrees`, `git.worktreeSupport`) in einem Strom zusammen. Die Kennungen der Operationen und was je Eintrag Dateien oder Ordner nennt, stehen in der [Tabelle](../../architecture/research/einordnung/a-git.md) unter „am Dienst bestätigt für git/12“.
- 2026-12-26 (Bau): Alle dreizehn Operationen stehen; wie sie zusammenhängen, sagt `docs/architecture.md` unter „Branch, Checkout und Worktrees beobachten, Prüfung lesen“. Abweichungen und Grenzen:
  - **Ereignisse:** Im Fenstervertrag entfallen `git.watch-branch`, `git.watch-checkout` und `git.watch-worktrees` als Nachrichten und `git.branch`, `git.checkout`, `git.worktrees` und `git.worktree-support` als Ereignisse, wie es das Rezept verlangt; das Fenster abonniert die Ströme. Alle übrigen Einträge behalten Kennung und Antwortform. Der Test „zwei Zusammenbauten teilen keinen `WindowPart`“ zählt darum vier statt sechs Teile: Branch und Checkout haben keinen mehr je Fenster.
  - **Installation von Git:** Wechselt sie, liest der Wächter des Checkouts selbst neu; das Fenster meldet sich dafür nicht mehr neu an. Der alte Test dazu (`git-checkout.installation.test.ts`) ist durch einen am Wächter ersetzt (`checkout-follow.test.ts`).
  - **Besitzer und andere:** Das Fenster liest `git.review-diff` und `git.worktree-text` weiter aus dem Stand seiner Ansicht, jeder andere frisch. Ändert sich der Worktree dazwischen, können beide verschieden antworten.
  - **Zustand eines Worktrees:** `git.watch-checkout` zählt für andere als den Besitzer keine gesperrte Datei mit. Das Wort „offene Änderungen“ in `git.watch-worktrees` tut es noch: Es sagt, dass dort etwas offen ist, nicht was.
  - **Erster Blick:** Sagt Git beim ersten Blick nichts Lesbares, beginnt `git.watch-worktrees` nicht (`git-failed`). Das Fenster versucht es nach einer Sekunde wieder, dann immer seltener, höchstens alle 30 Sekunden.
  - **Umgebung im Unterordner:** Die Fragen zu Worktrees gelten nur im Hauptordner eines Repositorys, wie vorher; sonst ist jeder Pfad `unknown-worktree`.
  - **Nicht geprüft:** Die Tests mit echtem Git brauchen Git 2.45; hier liegt 2.43. Sie liefen grün mit einer Hülle um `git`, die `--no-lazy-fetch` weglässt (für `events.real-git` und `checkout-state.real-git` nennt sie dazu 2.45 als Fassung). E2E, Build samt Einstiegsbudget, macOS, Windows und die laufende App sind nicht geprüft.
- 2026-12-26 (Frage 1, zu bestätigen): Die Erweiterung `worktrees` bekommt die Glieder `agentGate` und `scopes`, eingetragen mit Grund in `tests/lint/core-glieder-erlaubt.ts`. Ohne sie können ihre drei lesenden Einträge nicht durch das Tor fragen, wie das erste Kriterium es verlangt. **Empfehlung:** so lassen, wie bei der Erweiterung `git` (git/08, Frage 1).
- 2026-12-26 (Frage 2, zu bestätigen): Ist die Erweiterung `worktrees` abgeschaltet, bleiben `git.worktree-commit`, `git.clean-up-preview` und `git.remove-entries-preview` für CLI und Agenten rufbar, denn die feste Erweiterung `git` trägt sie bei (E146). **Empfehlung:** so lassen, sie lesen nur. Für die schreibenden aus git/18 sollte es vor dem Bau entschieden sein.
- 2026-12-26 (unabhängige Prüfung, zwei Befunde, beide bestätigt und behoben):
  - **Diff im Hauptordner, wenn die Umgebung ein Unterordner ist:** `git.worktree-diff` mit `worktree: null` lief im Unterordner, Git nennt Pfade aber ab dem obersten Ordner; die Antwort war leer oder `unreadable`. Diff und neue Datei kommen jetzt aus dem obersten Ordner des Checkouts, auch im Fenster. Dieselbe Schwäche in `RepositoryView.at(null)`: Es prüfte die Sperre zusätzlich an einem Ort, den es nicht gibt, und konnte eine offene Datei weglassen. Tests: `worktree-reading.real-git.test.ts`, `worktree-diff.test.ts`, `repository-view.test.ts`.
  - **`git.watch-checkout` blieb auf einem falschen Stand:** Der Strom liest `git status` nicht mehr selbst, sondern rechnet aus der Ausgabe des Wächters, bei jedem Blick. Damit fällt auch der Nachbarfall weg, dass sich eine offene statt einer gesperrten Datei ändert und die Zahl des Wächters gleich bleibt. Scheitert ein Blick des Wächters selbst, sagt der Strom wie das Fenster `null`, bis zum nächsten Blick. Tests: `git-streams.test.ts`.
  - Die Grenze „Umgebung im Unterordner“ oben gilt weiter nur für Fragen zu verknüpften Worktrees.
- 2026-12-26, **Entscheidung des Nutzers** zu Frage 1 (E323): Die Einträge in `core-glieder-erlaubt.ts` sind erlaubt, nur diese.
- 2026-12-27, Prüfung der Leitung, behoben: `git.watch-worktrees` endete mit `git-failed`, solange Git nicht antwortete; darum zeigte der Reiter „Worktrees“ seinen Satz dazu nie. Der Strom beginnt jetzt mit `silent` und einer leeren Liste und nennt die Worktrees, sobald Git antwortet. Der Grund `git-failed` entfällt für ihn.
- 2026-12-27, Nachprüfung von Paket 08 (369016128f), dieselben Befunde wie in git/08 hier behoben: Eine neue Datei in `git.worktree-diff` las der Kern für Agenten ohne die Tür des Datenordners. Sie und die Dateien der Prüfung (`git.worktree-text`, `git.review-diff`) gehen jetzt durch sie, und ein Git-Ordner oder ein Ort außerhalb des Worktrees ist dort zu.
  - **`git.show-worktree-file`:** nichts zu ändern. Sie gibt keinen Inhalt heraus; ein anderer als der Besitzer lässt nur neu lesen, was das Feld schon zeigt, und das Gelesene geht an das Fenster. Ein Pfad in einen Git-Ordner des Checkouts ist jetzt auch hier `outside-scope`.
  - Grenzen und nicht Geprüftes wie im letzten Kommentar von git/08.
- 2026-12-27, zweite Nachprüfung, ein Befund wie in git/08 bestätigt und behoben: `git.worktree-diff` gab eine Datei aus dem Git-Ordner heraus, wenn jemand diesen selbst während der Frage gegen einen Verweis tauschte. `git.worktree-text` und `git.review-diff` lesen durch dieselbe Sperre. Test, Nachbarstellen und Grenze stehen im letzten Kommentar von git/08.
