---
stage: verify
---

# 81: Board schreiben: Konfiguration, Session-Vorlagen und Prüfverlauf

**What to build:** Ein Aufrufer mit `control` speichert die Konfiguration des Boards, legt sie im Repository ab, schreibt und löscht Session-Vorlagen, legt die eingebauten Vorlagen an und schaltet das Führen des Prüfverlaufs, ohne Fenster.

**Type:** task

**Blocked by:** agenten-zugriff/54, 80

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 4 · Entscheidungen 76, 132, 135, 146, 107

**Anforderungen:** A2, A4, A11

Einträge (6): `workflow.setReviewHistory`, `workflow.saveConfig`, `workflow.storeConfigInRepo`, `workflow.saveTemplate`, `workflow.deleteTemplate`, `workflow.seedTemplates`. Einordnung je Eintrag: [Tabelle](../../architecture/research/einordnung/a-board-workflows.md), Gruppe B4. Präfix der Operationen: `board.*` (E146). Abweichung von der Erhebung: `workflow.setIndependentReview` steht in 86, weil der Schalter Rechte trägt (E132, E88). `workflow.setReviewHistory` und die lokale Konfiguration des Boards wandern später in die Einstellungsschicht (A14, E135); bis dahin bleiben sie eigene Operationen.

## Abnahmekriterien

- [x] Jeder Eintrag der Gruppe ist eine Operation des Katalogs mit Wirkung, Stufe und Antwortform aus der Tabelle, oder er fällt auf die dort genannte Operation. Die Route des Fensters ruft denselben Handler durch das Tor; die CLI liefert gegen einen Kern ohne Fenster dasselbe Ergebnis.
  - Prüfung: standard · Test je Operation: ein Handler, Fenster und CLI, gleiche Antwort · manual
  - Beleg: test · `board-settings-parity.test.ts` (Fenster und CLI je Operation, alte Antwortform) und `serve-core.board-settings.test.ts` (Kern ohne Fenster) grün · 76452d0d
- [x] Vor dem Bau ist je Eintrag am Dienst bestätigt, dass Einordnung und Stufe der Tabelle stimmen. Jede Abweichung steht mit Grund unter `## Comments`, und die Tabelle ist nachgeführt.
  - Prüfung: critical · Kommentar im Ticket; geänderte Zeilen der Tabelle im Diff · manual
  - Beleg: commit · Einordnung in Commit 248d14ba vor dem Bau: Kommentar im Ticket und Nachtrag in der Tabelle · 248d14ba
- [x] Jede Operation nimmt die Umgebung vom Aufrufer oder als Argument (agenten-zugriff/54), läuft ohne Fenster und berührt nur Daten dieses Ordners.
  - Prüfung: critical · Test im Zusammenbau ohne Fenster und mit zwei Ordnern · manual
  - Beleg: test · `serve-core.board-settings.test.ts` grün: zwei Ordner, der fremde bleibt bytegleich; `board-handlers.test.ts` je Aufrufer · 76452d0d
- [x] Jede Operation verlangt `control` im Ordner der Wirkung; ein Fehler antwortet mit einem geschlossenen Grund, und nichts bleibt halb geschrieben.
  - Prüfung: critical · Test je Art von Aufrufer; Test mit einem Abbruch mitten im Schreiben · manual
  - Beleg: test · `board-settings-parity.test.ts` („unter „Steuern“ ändert die CLI nichts“, „scheitert das Schreiben mittendrin“) und `entries.platform.test.ts` grün · 76452d0d
- [x] `workflow.saveConfig` schreibt nur über den gelesenen Stand und antwortet sonst mit einem geschlossenen Grund; `workflow.storeConfigInRepo` lässt eine vorhandene `.minimap/workflow.json` stehen.
  - Prüfung: critical · Test mit veraltetem Stand; Test mit vorhandener Datei · manual
  - Beleg: test · `board-settings-parity.test.ts` grün: veralteter Stand lokal und im Repository, zwei Schreiber zugleich, vorhandene und unlesbare `workflow.json` bleibt · 76452d0d
- [x] Eine Session-Vorlage mit Ablage im Profil (`origin`) schreibt und löscht nur `owner`, weil sie in jedem Ordner wirkt (A11); im Projekt (`.minimap/templates/`) genügt `control`.
  - Prüfung: critical · Test je Ablage und je Art von Aufrufer · manual
  - Beleg: test · `board-settings-parity.test.ts` „Session-Vorlagen im Profil“ (Fenster schreibt; CLI, fremder Client und Minimap-Agent bekommen `human-only`) und `face-parity.test.ts` grün · 76452d0d
- [x] Jedes Schreiben erscheint in den Strömen für Konfiguration und Vorlagen aus 71, für jeden Abonnenten der Umgebung.
  - Prüfung: standard · Test: Schreiben über die CLI, Änderung im Strom · manual
  - Beleg: test · `serve-core.board-settings.test.ts` grün: jedes Schreiben der CLI kommt bei zwei Abonnenten an, beim anderen Ordner nicht · 76452d0d

## Comments

- 2026-12-26, vor dem Bau am Dienst bestätigt (`src/main/workflow/save-config.ts`, `repo-config.ts`, `templates.ts`, `src/main/adapters/app-data/review-history.ts`): Alle sechs Einträge sind schreibend mit `control`, Antwortform Ergebnis, und brauchen kein Fenster. Die Kennungen stehen im Nachtrag „Umzug der Gruppe B4“ der [Tabelle](../../architecture/research/einordnung/a-board-workflows.md). Abweichungen mit Grund:
  - Vorlagen im Profil bekommen eigene Operationen, die nur der Mensch auslöst (`board.save-local-template`, `board.delete-local-template`, `board.seed-local-templates`). So weist das Tor jeden anderen ab, vor Eingabe und Rückfrage, und keine Eingabe nennt einen Ort.
  - Die lokale Konfiguration trug bisher keinen gelesenen Stand; zwei Schreiber überschrieben einander still. Das fünfte Kriterium verlangt ihn, darum nennt `board.watch-config` jetzt für beide Orte `revision`, und auch das Fenster schickt ihn.
  - Löschen einer Vorlage und Ausschalten des Prüfverlaufs löschen Daten endgültig und tragen als erste Operationen `destructive` (E186).
- 2026-12-26, gebaut (`76452d0d`):
  - Sichtbar anders im Fenster ist nur, was das fünfte Kriterium verlangt: Speichert jemand anderes die lokale Konfiguration dazwischen, überschreibt das Fenster sie nicht mehr still, sondern meldet es. Der Satz dazu ist neu (`configSource.changedLocal`), weil der vorhandene von `.minimap/workflow.json` spricht.
  - Der Import neuer Epics prüft jetzt ebenfalls den lokalen Stand und versucht es mit dem neuen noch einmal.
  - Ob die alten Prompts in `.minimap/workflow.json` bleiben, hängt auch an den lokalen Vorlagen. Das liest Minimap für sich, gleich wer speichert; sonst schriebe die CLI eine andere Datei als das Fenster. Ein Aufrufer könnte daraus höchstens schließen, dass es eine lokale Vorlage gibt, nie ihren Namen oder Inhalt.
  - Liegt der Ordner der Tickets in Minimaps Datenordner, liest ein anderer als der Besitzer `root: ""`. Schickt er es zurück, bleibt der Ordner; ins Repository legt er die Konfiguration dann nicht ab (`outside-scope`), sonst stünde der Pfad dort.
  - Eine Vorlage ohne Stand zu überschreiben oder zu löschen gibt es nicht mehr. Der Vertrag erlaubte es, die Oberfläche tat es nie.
  - `board.save-config` ist an der Konfiguration selbst streng: Ein unbekanntes Feld ist `invalid-input`. Unbekannte Schlüssel, die schon in der Datei stehen, bleiben.
- Frage: Den Stand der Konfiguration und der Vorlagen nennen nur Ströme (`board.watch-config`, `board.watch-templates`). Über die CLI genügt die erste Zeile (`| head -1`), MCP bietet aber keine Ströme an; ein Agent am MCP-Server kann diese Operationen darum nur mit der CLI sinnvoll nutzen. Empfehlung: zwei lesende Operationen `board.config` und `board.templates` mit Stufe `see` über denselben Quellen, in einem eigenen Ticket. Plan und Ticket nennen sie nicht, darum hier nicht gebaut.
- Nicht geprüft: E2E, die laufende App, das Budget des Einstiegs (`npm run budget`), Windows und macOS. Rot blieben `git-panel-native` und `package-sources` (dieser Container hat kein `ssh-keygen` und Git 2.43). `quality:static` nennt weiter nur `useAgentSteeringStore.follow`, wie davor.
- 2026-12-26, unabhängige Prüfung, ein Befund behoben: Der Stand der lokalen Konfiguration hing an der Sprache der App. Nach einem Sprachwechsel lehnte das Fenster das nächste Speichern ab, obwohl niemand etwas geändert hatte. Er kommt jetzt aus dem gespeicherten Eintrag.
- 2026-12-26, beim Zusammenführen mit 77: Der Ort der Worktrees ist in `board.watch-config` ebenso verborgen wie der Ordner der Tickets, wenn er in Minimaps Datenordner liegt. Darum bleibt auch er beim Speichern stehen, und ins Repository kommt er nicht (`outside-scope`).
