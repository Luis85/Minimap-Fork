# 20: Pull Requests schreiben: abgleichen, hinausschieben, veröffentlichen und CI neu starten

**What to build:** Ein Aufrufer mit `control` gleicht die Pull Requests mit GitHub ab, schiebt den Branch eines Pull Requests hinaus, veröffentlicht ihn, koppelt ihn mit einem Pull Request auf GitHub, kommentiert dort und startet CI-Läufe neu, ohne Fenster.

**Type:** task

**Blocked by:** agenten-zugriff/54, workflow-board/68, 19

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 9 · Entscheidungen 76, 116, 124, 143, 146, 97, 107

**Anforderungen:** A2, A4, A11

Einträge (2): `pullRequests.change`, `pullRequests.workflows`. Einordnung je Eintrag: [Tabelle](../../architecture/research/einordnung/a-git.md), Gruppe G5. Präfix der Operationen: `pullRequests.*` (E146). Nach E124 gehen `push`, `publish` und die übrigen Arten mit `control`; ein Feld `confirmed` nennt der Plan für sie nicht.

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
- [ ] Von `pullRequests.change` werden hier Operationen (E124): `sync`, `push`, `publish` und `remote` je `op` (`pair`, `unpair`, `comment`, `pull`, `push`); von `pullRequests.workflows` die `op` `rerun` und `failed`.
  - Prüfung: standard · Test je Art gegen ein GitHub aus `tests/fakes/` · manual
- [ ] Hält ein anderer Schreiber den Checkout des Branches, antworten `push` und `publish` mit `busy`. Ohne Netz antwortet jede Operation mit `offline`, und der Eintrag im Projekt bleibt unverändert.
  - Prüfung: critical · Test mit belegtem Checkout; Test ohne Netz · manual
- [ ] Keine Operation der Gruppe genehmigt oder mergt: `approve` und `merge` stehen in 21 (E124).
  - Prüfung: review · Liste der Operationen im Diff · manual

## Comments

- 2026-12-25 (ABGLEICH-4): Nach E264 setzt und entfernt das Label `fastlane` an einem Pull Request nur der Mensch. `sync`, `push`, `publish` und `remote` ändern es darum nicht im Auftrag eines Agenten: Keine nimmt es als Eingabe. `pull-requests.set-fastlane` und die Art `fastlane` von `pullRequests.change` stehen nicht in diesem Ticket (siehe 19).
- 2026-12-25 (ABGLEICH-4): Pull Request #333 hat außerdem `pull-requests.release-claim` gebracht (gibt den gezeigten Anspruch eines Rechners auf GitHub frei, auch einen fremden, workflows/85). Der Eintrag schreibt auf GitHub; 14 nennt ihn, trägt aber nur Lesendes. Vor dem Bau einordnen.
