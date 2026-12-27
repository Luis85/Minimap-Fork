---
stage: verify
---

# 82: Board schreiben: Belege, Prüfablauf, Prüfnotizen und Rücknahme

**What to build:** Ein Aufrufer mit `control` schreibt, was zur Prüfung eines Tickets gehört: Belege, Prüfablauf, Prüfnotizen, den Auftrag zum Beginn, Entscheidungen zu Änderungen außerhalb des Auftrags, ein Bug-Ticket aus der Prüfung und die Rücknahme einer schnellen Abnahme. Die Abnahme selbst gehört nicht dazu.

**Type:** task

**Blocked by:** agenten-zugriff/54, 81, 75

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 4 · Entscheidungen 67, 76, 124, 146, 107

**Anforderungen:** A2, A4, A11

Einträge (7): `workflow.undoQuick`, `workflow.reportBug`, `workflow.changePointEvidence`, `workflow.chooseExtra`, `workflow.saveRunbook`, `workflow.changeReviewNotes`, `workflow.beginAssignment`. Einordnung je Eintrag: [Tabelle](../../architecture/research/einordnung/a-board-workflows.md), Gruppe B5. Präfix der Operationen: `board.*` (E146).

## Abnahmekriterien

- [x] Jeder Eintrag der Gruppe ist eine Operation des Katalogs mit Wirkung, Stufe und Antwortform aus der Tabelle, oder er fällt auf die dort genannte Operation. Die Route des Fensters ruft denselben Handler durch das Tor; die CLI liefert gegen einen Kern ohne Fenster dasselbe Ergebnis.
  - Prüfung: standard · Test je Operation: ein Handler, Fenster und CLI, gleiche Antwort · manual
  - Beleg: test · `board-review-write-parity.test.ts`, `board-review-files-parity.test.ts` (Fenster und CLI, gleiche Dateien) und `face-parity.test.ts` grün; ohne Fenster `serve-core.board-review-writing.test.ts` · 983d2258
- [x] Vor dem Bau ist je Eintrag am Dienst bestätigt, dass Einordnung und Stufe der Tabelle stimmen. Jede Abweichung steht mit Grund unter `## Comments`, und die Tabelle ist nachgeführt.
  - Prüfung: critical · Kommentar im Ticket; geänderte Zeilen der Tabelle im Diff · manual
  - Beleg: commit · Einordnung in Commit e8d255a1 vor dem Bau: Kommentar im Ticket und Nachtrag in der Tabelle · e8d255a1
- [x] Jede Operation nimmt die Umgebung vom Aufrufer oder als Argument (agenten-zugriff/54), läuft ohne Fenster und berührt nur Daten dieses Ordners.
  - Prüfung: critical · Test im Zusammenbau ohne Fenster und mit zwei Ordnern · manual
  - Beleg: test · `serve-core.board-review-writing.test.ts` grün: zwei Ordner mit gleichnamigem Ticket, der fremde bleibt bytegleich; `board-handlers.test.ts` je Aufrufer · 983d2258
- [x] Jede Operation verlangt `control` im Ordner der Wirkung; ein Fehler antwortet mit einem geschlossenen Grund, und nichts bleibt halb geschrieben.
  - Prüfung: critical · Test je Art von Aufrufer; Test mit einem Abbruch mitten im Schreiben · manual
  - Beleg: test · `board-review-write-parity.test.ts` („Zugriff“, je Operation), `board-review-files-parity.test.ts` (Abbruch: keine Belegdatei, kein Ordner, kein Bug) und `entries.platform.test.ts` grün · 983d2258
- [x] `workflow.undoQuick` nimmt das Token aus 75 von jedem Aufrufer mit `control` und antwortet nach der Frist oder mit unbekanntem Token mit `expired`.
  - Prüfung: critical · Test: Abnahme im Fenster, Rücknahme über die CLI innerhalb der Frist und danach · manual
  - Beleg: test · `board-review-files-parity.test.ts` „Rücknahme einer schnellen Abnahme“ grün: Abnahme als Besitzer, über die CLI nach 14,999 s zurück, nach 15 s `expired`; `quick-acceptance.test.ts` je Aufrufer · 983d2258
- [x] Den Autor einer Prüfnotiz (`workflow.changeReviewNotes`) setzt die Operation aus dem Aufrufer, nie aus einem Argument; für das Fenster bleibt er `human`.
  - Prüfung: critical · Test je Art von Aufrufer · manual
  - Beleg: test · `board-review-write-parity.test.ts` grün: Fenster schreibt als Mensch, Client, Minimap-Agent und ein Feld `author` nicht; am Dienst selbst ebenso · 983d2258
- [x] Keine Operation der Gruppe nimmt ein Ticket ab oder gibt es zurück: `workflow.decide`, `workflow.quickAccept` und `workflow.adoptReview` stehen in 86 (E124).
  - Prüfung: review · Liste der Operationen im Diff · manual
  - Beleg: test · `board-review-write-catalog.test.ts` grün: wörtliche Liste der 18 Operationen, keine nimmt ab oder gibt zurück · 983d2258

## Comments

- 2026-12-26, vor dem Bau am Dienst bestätigt: Alle sieben Einträge sind schreibend mit `control`, Antwortform Ergebnis, und brauchen kein Fenster. Die Kennungen stehen im Nachtrag „Umzug der Gruppe B5 ohne Abnahme“ der [Tabelle](../../architecture/research/einordnung/a-board-workflows.md). Abweichungen mit Grund:
  - `workflow.changeReviewNotes` hat zehn Arten, `workflow.changePointEvidence` drei; nach E116 wird je Art eine Operation daraus.
  - Eine Prüfnotiz speichert keinen Autor. Der „Autor“ ist heute das Argument `actor` von `src/main/workflow/review-notes.ts`: Ein Agent darf Notizen nur beginnen und als behoben melden, alles andere ist dem Menschen vorbehalten. Diese Regel bleibt. Darum tragen die acht übrigen Arten `callers: 'human'`, und der Dienst setzt den Autor zusätzlich selbst aus dem Aufrufer.
  - Ein Token der Rücknahme galt nur für den Aufrufer, der abnahm; das fünfte Kriterium verlangt jeden mit `control`.
- 2026-12-26, gebaut (`983d2258`):
  - Alles zu einem Ticket wartet jetzt in der Warteschlange der Prüfung (`reviewQueue`); ein Bug wartet mit den anderen neuen Tickets.
  - Scheitert das Profil, nachdem die Datei eines Belegs schon geschrieben war, blieb sie bisher liegen. Sie geht jetzt wieder weg, ebenso ein eben angelegter Ordner `assets` oder `runbooks`.
  - Eine Operation nennt nach dem Schreiben nur das Geänderte. Den ganzen Stand liest das Fenster gleich danach; schrieb dazwischen jemand anderes, zeigt es dessen Stand mit.
  - Das Token der Rücknahme gilt für jeden Aufrufer, der es kennt. Liegt das Ticket für ihn in Minimaps Datenordner, ist die Antwort `expired`, und das Token bleibt gültig. Heute verlässt das Token das Fenster nicht, das abnahm; eine CLI bekommt es erst mit workflow-board/86 oder vom Nutzer.
  - `board.remove-review-note` trägt `destructive`, weil ein entfernter Entwurf in keinem Verlauf steht.
  - `board.write-point-text` überschreibt den Text ohne gelesenen Stand, wie das Fenster bisher. Belege haben keine Fassung.
- Frage: Dürfen Agenten eigene Prüfnotizen anlegen? Die Regel im Dienst ließ es schon vor diesem Ticket nicht zu, und eine Notiz speichert nicht, wer sie schrieb. Empfehlung: so lassen, bis eine Notiz ihren Autor trägt und die Oberfläche ihn zeigt; dann ein eigenes Ticket, das `board.add-review-note` für `control` öffnet.
- Frage: Soll `board.choose-extra` dem Menschen vorbehalten sein? Nach Tabelle und Ticket genügt `control`. Damit könnte ein Agent seine eigene Änderung außerhalb des Auftrags annehmen, und genau diese Annahme prüft die schnelle Abnahme. Abnehmen kann weiter nur der Mensch. Empfehlung: `callers: 'human'`, wie bei den Prüfnotizen.
- Nicht geprüft: E2E, die laufende App, `npm run budget`, `npm run quality:change`, Windows und macOS. Rot blieben `git-panel-native`, `package-sources` und `git/events.real-git` (Git dieses Containers) sowie `tests/lint/wege-in-den-auftrag.test.ts`: Seine Liste nennt noch `workflow-runs.ts` für Ereignisse, die seit dem Umzug des Monitors in `all.ts` geprüft werden. Dieses Ticket berührt beide Dateien nicht.
- 2026-12-26, unabhängige Prüfung, ein Befund: Einen Beleg bis 10 MB nimmt `board.add-point-asset` nur vom Fenster. **Grenze:** Auf der Befehlszeile passen etwa 90 KB (ein Argument ist unter Linux auf 128 KiB begrenzt, unter Windows ist noch weniger Platz), über die Tür etwa 5 MB. Die Beschreibung nennt das jetzt. Dieselbe Grenze gilt für Bilder in 72; die Empfehlung dort (eigenes Ticket für große Eingaben) bleibt.
- 2026-12-26, beim Zusammenführen: `board.choose-extra` weist wie das Lesen (79) auch eine Datei ab, deren Ort im Hauptordner in Minimaps Datenordner liegt.
- 2026-12-26, **Entscheidung des Nutzers** zur Frage nach `board.choose-extra` (E318): Nur der Mensch entscheidet über geänderte Dateien außerhalb des Auftrags. Jeder andere bekommt `human-only`; lesen kann er die Entscheidungen weiter mit `board.extra-choices`.
- 2026-12-26, Prüfung der Leitung (`b3f96214`), schwerer Befund behoben: E318 ließ sich mit `board.begin-assignment` umgehen. Ein Agent änderte `package.json`, schrieb den Pfad ins Ticket und hielt danach den Auftrag fest; die Datei galt als beauftragt.
  - Für jeden außer dem Menschen hält die Operation nichts mehr fest, sobald die Arbeit begonnen hat, und antwortet `recorded: false`, wie schon bei einem bearbeiteten Altticket. Begonnen hat sie, wenn ein Worktree des Tickets oder seines Features committete oder offene Änderungen hat; ein nur geändertes Ticket zählt nicht. Kann Git es nicht sagen, kommt `write-failed`.
  - Test mit dem Ablauf aus dem Bericht, je Aufrufer: `tests/unit/main/app/begin-assignment.test.ts`.
  - **Grenzen:** Hat ein anderes Ticket des Features schon Änderungen im gemeinsamen Worktree, hält nur der Mensch fest. Wer mit „Steuern“ einen Pfad ins Ticket schreibt, **bevor** er etwas ändert, beauftragt ihn weiter: Den Text eines Tickets darf er ändern. Ebenso unerkannt bleiben Änderungen in einem Worktree, der weder Ticket noch Feature gehört.
  - Die Warteschlange der Prüfung ist jetzt auch für Belege, Prüfablauf, Entscheidung und Auftrag getestet (`board-review-queue.test.ts`).
  - Nach E318 und der Regel für Prüfnotizen gilt „Fenster und CLI gleich“ (erstes Kriterium) nicht für `board.choose-extra` und die acht Notizarten des Menschen: Dort bekommt die CLI `human-only`.
- 2026-12-26, unabhängige Prüfung, Befunde behoben: Löste ein Agent zuerst die Session vom Ticket (`board.unlink-session`), zählte ihr Worktree nicht mehr, und er konnte den Auftrag doch festhalten. Jetzt zählen auch Worktrees, die niemandem gehören. Das Feature aus einem Branch gilt nach seinem Slug, und ein neuer, noch nicht angesehener Worktree ergibt `write-failed`. Tests: `work-begun.test.ts`, `begin-assignment.test.ts`.
  - **Grenzen, ergänzt:** Offen bleibt der Worktree eines anderen Tickets oder Features, wenn keine Session dieses Tickets verknüpft ist. Umgekehrt hält nur der Mensch fest, solange irgendein Worktree ohne Besitzer Änderungen hat.
- 2026-12-26: Bei `recorded: false` nennt `because` den Grund (`not-needed` oder `work-began`). **Grenze, ergänzt:** Wer seine Änderung vor dem Aufruf weglegt (`git stash`) und danach zurückholt, wird nicht erkannt.
