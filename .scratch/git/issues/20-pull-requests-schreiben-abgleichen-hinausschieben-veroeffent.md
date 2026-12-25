# 20: Pull Requests schreiben: abgleichen, hinausschieben, veröffentlichen und CI neu starten

**What to build:** Ein Aufrufer mit `control` gleicht die Pull Requests mit ihrer Plattform (GitHub oder Azure DevOps) ab, holt Commits, schiebt den Branch eines Pull Requests hinaus, veröffentlicht ihn, koppelt ihn mit einem Pull Request auf der Plattform, kommentiert dort und startet CI-Läufe neu, ohne Fenster.

**Type:** task

**Blocked by:** agenten-zugriff/54, workflow-board/68, 19

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 9 · Entscheidungen 76, 116, 124, 143, 146, 97, 107

**Anforderungen:** A2, A4, A11

Einträge (4): `pullRequests.change`, `pullRequests.workflows` und seit Pull Request #336 `pullRequests.sync` und `pullRequests.fetchCommits` ([Tabelle zu #336](../../architecture/research/einordnung/c-azure-devops.md)). Einordnung je Eintrag: [Tabelle](../../architecture/research/einordnung/a-git.md), Gruppe G5. Präfix der Operationen: `pullRequests.*` (E146). Nach E124 gehen `push`, `publish` und die übrigen Arten mit `control`; ein Feld `confirmed` nennt der Plan für sie nicht.

**Offene Frage an den Nutzer (AD2):** Darf ein Agent mit `control` auch an einem Pull Request bei Azure DevOps schreiben? ADR `0058-pull-requests-ueber-eine-plattform` verlangt dafür die Rückfrage im Fenster, E124 kannte nur GitHub. Empfohlen ist: wie bei GitHub. Sie hält den Bau nicht auf; ohne Antwort gilt das Engere (Kriterium zu `owner`).

**Wartet auf:** Pull Request #333 (Autopiloten) in `main` (E143; #358 ist seit dem 24. Dezember in `main`)

## Abnahmekriterien

- [ ] Jeder Eintrag der Gruppe ist eine Operation des Katalogs mit Wirkung, Stufe und Antwortform aus der Tabelle, oder er fällt auf die dort genannte Operation. Die Route des Fensters ruft denselben Handler durch das Tor; die CLI liefert gegen einen Kern ohne Fenster dasselbe Ergebnis.
  - Prüfung: standard · Test je Operation: ein Handler, Fenster und CLI, gleiche Antwort · manual
- [ ] Vor dem Bau ist je Eintrag am Dienst bestätigt, dass Einordnung und Stufe der Tabelle stimmen. Jede Abweichung steht mit Grund unter `## Comments`, und die Tabelle ist nachgeführt.
  - Prüfung: critical · Kommentar im Ticket; geänderte Zeilen der Tabelle im Diff · manual
- [ ] Jede Operation nimmt die Umgebung vom Aufrufer oder als Argument (agenten-zugriff/54), läuft ohne Fenster und berührt nur Daten dieses Ordners.
  - Prüfung: critical · Test im Zusammenbau ohne Fenster und mit zwei Ordnern · manual
- [ ] Jede Operation verlangt `control` im Ordner der Wirkung; ein Fehler antwortet mit einem geschlossenen Grund, und nichts bleibt halb geschrieben.
  - Prüfung: critical · Test je Art von Aufrufer; Test mit einem Abbruch mitten im Schreiben · manual
- [ ] Hier werden Operationen (E124): `sync` (seit Pull Request #336 der eigene Eintrag `pullRequests.sync`), von `pullRequests.change` `push`, `publish` und `remote` je `op` (`pair`, `unpair`, `comment`, `pull`, `push`), dazu `pullRequests.fetchCommits`; von `pullRequests.workflows` die `op` `rerun` und `failed`.
  - Prüfung: standard · Test je Art gegen ein GitHub aus `tests/fakes/`, `sync`, `remote`, `push`, `publish` und `fetchCommits` auch gegen eine Plattform aus der Fähigkeit `pull-request-source` · manual
- [ ] Hält ein anderer Schreiber den Checkout des Branches, antworten `push` und `publish` mit `busy`. Ohne Netz antwortet jede Operation mit `offline`, und der Eintrag im Projekt bleibt unverändert.
  - Prüfung: critical · Test mit belegtem Checkout; Test ohne Netz · manual
- [ ] Keine Operation der Gruppe genehmigt oder mergt: `approve` und `merge` stehen in 21 (E124).
  - Prüfung: review · Liste der Operationen im Diff · manual
- [ ] `pullRequests.sync` hält während des Abrufs keine Sperre: Andere Änderungen am Projekt gehen weiter. Hat Minimap inzwischen selbst bei der Plattform geschrieben, verwirft es die geholte Liste (`stale`); ein zweiter Abgleich desselben Projekts antwortet mit `busy`. Bricht der Aufrufer ab, bleibt der alte Stand (`cancelled`).
  - Prüfung: critical · Test mit einer Änderung und mit einem Schreiben während des Abgleichs; Test mit Abbruch vor und nach der Antwort · manual
- [ ] Sieht der Abgleich bei Azure DevOps einen Merge zuerst, trägt er Zustand und Zeit in den Datensatz ein, sonst nichts, und nur im Worktree des Pull Requests oder in der einzigen Kopie. Geschrieben wird nur in Worktrees der Umgebung des Aufrufers.
  - Prüfung: critical · Test mit einem Worktree, einer Kopie und mehreren gleichen Kopien; Vergleich der übrigen Ordner · manual
- [ ] `pullRequests.fetchCommits` holt nur aus `origin`, wenn das Repository des Pull Requests dort liegt, und ändert keinen Branch, keinen Remote-Branch und kein `FETCH_HEAD`.
  - Prüfung: critical · Test mit Vergleich aller Refs vorher und nachher; Test mit inzwischen anderem `origin` · manual
- [ ] Vor jedem Schreiben bei der Plattform vergleicht der Kern Konto, Repository und Commit mit denen der Eingabe, bei Azure DevOps das Konto über seine Kennung und dazu die bestätigte Verbindung. Bleibt dort die Antwort des Dienstes aus, ist der Grund `maybe-written`, nie ein Fehlschlag. Ein zweiter Versuch sendet auf keiner Plattform einen Text doppelt.
  - Prüfung: critical · Test je Vorgang und je Abweichung; Test mit Zeitgrenze nach dem Schreiben, auch nach einem Neustart · manual
- [ ] Gehört `origin` oder der Pull Request zu Azure DevOps, nehmen `push`, `publish` und `remote` mit `comment` und `push` nur `owner` an, solange AD2 nicht anders beantwortet ist: Jeder andere Aufrufer bekommt auch mit `control` einen geschlossenen Grund, bevor etwas hinausgeht. Der Handler prüft das, nicht die Fähigkeit `pull-request-source`. Für GitHub gilt `control` (E124). Die Antwort des Nutzers steht unter `## Comments`.
  - Prüfung: critical · Test je Operation, je Plattform und je Art von Aufrufer; Test zählt die Aufrufe der Fähigkeit und von `git push` · manual
- [ ] Ein Datensatz bekommt beim Koppeln und Veröffentlichen mit Azure DevOps den Block `azure_devops` und Fassung 4, beim Lösen wieder Fassung 3. Mailadressen und Namen von Personen kommen nicht hinein.
  - Prüfung: critical · Test des Datensatzes vor und nach `pair`, `unpair` und `publish` je Plattform · manual

## Comments

- 2026-12-25 (ABGLEICH-4): Nach E264 setzt und entfernt das Label `fastlane` an einem Pull Request nur der Mensch. `sync`, `push`, `publish` und `remote` ändern es darum nicht im Auftrag eines Agenten: Keine nimmt es als Eingabe. `pull-requests.set-fastlane` und die Art `fastlane` von `pullRequests.change` stehen nicht in diesem Ticket (siehe 19).
- 2026-12-25 (ABGLEICH-4): Pull Request #333 hat außerdem `pull-requests.release-claim` gebracht (gibt den gezeigten Anspruch eines Rechners auf GitHub frei, auch einen fremden, workflows/85). Der Eintrag schreibt auf GitHub; 14 nennt ihn, trägt aber nur Lesendes. Vor dem Bau einordnen.
- 2026-12-25 (Einordnung von #336): Sechs Kriterien neu, eines erweitert (die Prüfung gegen eine zweite Plattform), keines gelockert. `sync` ist im Vertrag ein eigener Eintrag und keine Art von `change` mehr; `fetchCommits` ist neu. Die Regeln zu Konto, Commit und unbekanntem Ausgang gelten im Code schon (ADR `0058`); sie stehen hier, damit der Umzug sie für jeden Aufrufer hält. `rerun` und `failed` gibt es nur bei GitHub.
