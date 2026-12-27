---
stage: verify
---

# 83: Board und Workflows: Ticketdatei eines Worktrees zeigen, Assistent der Workflows fragen

**What to build:** Ein Aufrufer zeigt die Ticketdatei eines Worktrees in der Vorschau eines Fensters, liest ihren Pfad und fragt den Assistenten der Workflows nach Vorschlägen.

**Type:** task

**Blocked by:** agenten-zugriff/54, 82

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 4 · Entscheidungen 76, 116, 121, 122, 123, 146, 107

**Anforderungen:** A2, A4, A11

Einträge (2): `workflow.showTicketCopy`, `workflowAssistant.ask`. Einordnung je Eintrag: [Tabelle](../../architecture/research/einordnung/a-board-workflows.md), Gruppe B12. Präfix der Operationen: `board.*` und `workflows.*` (E146). Fensterprivat und in keiner Gruppe: `workflow.openTicketFile`, `workflow.openTicketImage` (E116), `workflow.pendingLinks`, `workflow.rememberLink`, `workflow.forgetLink` (E122). Der Lauf zum Modell des Assistenten geht mit Schritt 6 durch die Harness-Laufzeit (A6); hier bleibt sein heutiger Weg.

## Abnahmekriterien

- [x] Jeder Eintrag der Gruppe ist eine Operation des Katalogs mit Wirkung, Stufe und Antwortform aus der Tabelle, oder er fällt auf die dort genannte Operation. Die Route des Fensters ruft denselben Handler durch das Tor; die CLI liefert gegen einen Kern ohne Fenster dasselbe Ergebnis.
  - Prüfung: standard · Test je Operation: ein Handler, Fenster und CLI, gleiche Antwort · manual
  - Beleg: test · `ticket-copy.test.ts` und `workflow-assistant.test.ts` (`tests/unit/main/app/`: Fenster, CLI und Agenten über einen Handler), `board-parity.test.ts`, `face-parity.test.ts` und `serve-core.ticket-copy.test.ts` grün · b4d2f542
- [x] Vor dem Bau ist je Eintrag am Dienst bestätigt, dass Einordnung und Stufe der Tabelle stimmen. Jede Abweichung steht mit Grund unter `## Comments`, und die Tabelle ist nachgeführt.
  - Prüfung: critical · Kommentar im Ticket; geänderte Zeilen der Tabelle im Diff · manual
  - Beleg: commit · Einordnung in Commit e8b75c6a vor dem Bau: Kommentar im Ticket und Nachtrag in der Tabelle · e8b75c6a
- [x] Jede Operation nimmt die Umgebung vom Aufrufer oder als Argument (agenten-zugriff/54), läuft ohne Fenster und berührt nur Daten dieses Ordners.
  - Prüfung: critical · Test im Zusammenbau ohne Fenster und mit zwei Ordnern · manual
  - Beleg: test · `serve-core.ticket-copy.test.ts` grün: zwei Ordner, kein Fenster, je Token der eigene Ordner und Lauf · b4d2f542
- [x] Lesende Operationen verlangen die Stufe der Tabelle, schreibende `control` im Ordner der Wirkung; ein Fehler antwortet mit einem geschlossenen Grund, und nichts bleibt halb geschrieben.
  - Prüfung: critical · Test je Art von Aufrufer und Stufe; Test mit einem Abbruch mitten im Schreiben · manual
  - Beleg: test · `ticket-copy.test.ts` („Ansicht“ zeigt, „Sehen“ nennt den Pfad), `workflow-assistant.test.ts` (unter „Steuern“ kein Lauf, Abbruch beendet ihn) und `entries.platform.test.ts` grün; keine Operation der Gruppe schreibt eine Datei · b4d2f542
- [x] `workflow.showTicketCopy` wird eine Operation mit Wirkung `navigate` und Stufe `view` (E121); sie nimmt `slot` und antwortet ohne Fenster mit `no-window`.
  - Prüfung: standard · Test mit und ohne Fenster · manual
  - Beleg: test · `ticket-copy.test.ts` und `serve-core.status.test.ts` grün: mit und ohne Fenster, fremder Ordner, fremdes Feld · b4d2f542
- [x] Eine lesende Operation (Stufe `see`) nennt zu einem Ticket Worktree und Pfad der geltenden Fassung oder `main`. `workflow.openTicketFile` und `workflow.openTicketImage` bleiben beim Fenster (E116) und bestimmen ihren Pfad über denselben Handler.
  - Prüfung: standard · Test: gleicher Pfad wie der, den `openTicketFile` öffnet · manual
  - Beleg: test · `ticket-copy.test.ts` „genau den, den das Fenster im System öffnet“ grün, dazu ein Bild aus demselben Ordner · b4d2f542
- [x] `workflowAssistant.ask` wird eine Operation mit `control`, die keinen Dialog öffnet: Die Zustimmung vor dem Lauf zum Modell fragt die Route des Fensters, bevor sie den Handler ruft (E123). Der Lauf endet mit dem Abbruch seines Aufrufers, nicht mit einem Fenster.
  - Prüfung: critical · Test ohne Fenster: kein Dialog, Lauf mit einem Modell aus `tests/fakes/`; Test der Route: ohne „Erlauben“ kein Lauf · manual
  - Beleg: test · `workflow-assistant.test.ts` grün: CLI ohne Dialog, im Fenster ohne „Erlauben“ kein Lauf, der Lauf überlebt das Schließen eines Fensters und endet mit dem Abbruch seines Aufrufers · b4d2f542

## Comments

- 2026-12-26, vor dem Bau am Dienst bestätigt: Beide Einträge laufen ohne eigenen Zustand je Fenster außer dem Feld der Vorschau. Kennungen, Wirkung und Stufe stehen im Nachtrag „Umzug der Gruppe B12“ der [Tabelle](../../architecture/research/einordnung/a-board-workflows.md). Abweichungen mit Grund:
  - `workflow.showTicketCopy` steht in der Erhebung mit `control` als Vorschlag; E121 sagt `view`.
  - Der Dienst öffnet kein Feld, er tauscht den Inhalt eines Feldes, das schon da ist. Zeigt es die Datei im Hauptordner im Editor, stünde dort sonst der Text aus dem Worktree, und Speichern schriebe ihn in den Hauptordner. Darum gilt für jeden außer dem Fenster selbst: Das Feld muss schon die Kopie dieses Tickets zeigen, sonst `not-visible`.
  - `workflowAssistant.ask` ist schreibend mit `control`, wie E123 es sagt; geschrieben wird dabei nichts, es läuft ein Modell.
- 2026-12-26, gebaut (`b4d2f542`):
  - Was schon ohne Lauf scheitert (kein Anbieter, zu groß, Geheimnis im Text, unbrauchbarer Workflow), prüft die Route des Fensters wie bisher vor dem Dialog, mit derselben Funktion wie der Dienst (`assistantRefusal`). So stimmt niemand einem Lauf zu, den es nicht gibt.
  - Der Vorschau-Wächter merkt sich jetzt je Feld, welche Datei aus welchem Ordner es zeigt (`shownIn`). Daran erkennt `board.show-ticket-copy`, ob ein anderer Aufrufer das Feld ändern darf.
  - Für einen Agenten gilt der Assistent mit denselben Dateien wie sonst: Ob es einen Skill oder ein Agentenprofil gibt, liest er ohne Minimaps Datenordner.
- Frage: Ein Agent kann die Kopie eines Tickets heute nicht selbst in einem neuen Feld öffnen; `board.show-ticket-copy` frischt nur ein Feld auf, das sie schon zeigt. Welche Felder es gibt, nennt `view.show` nicht. Empfehlung: `open.file` und `open.ticket` später auf die geltende Fassung aus `board.ticket-copy` führen. Sie öffnen ein Feld mit `control` und dem Vorschlag, wenn der Nutzer beschäftigt ist. Plan und Ticket nennen das nicht, darum hier nicht gebaut.
- Nicht geprüft: E2E, die laufende App, `npm run budget`, Windows und macOS. Rot blieben `git-panel-native`, `package-sources` und `file-list.platform` (dieser Container: altes Git, läuft als root) sowie `tests/lint/wege-in-den-auftrag.test.ts` wie bei 82.
- 2026-12-26, unabhängige Prüfung, zwei Befunde behoben:
  - Galt inzwischen der Hauptordner, beendete ein fremder Aufruf von `board.show-ticket-copy` still die Aktualisierung des Feldes. Jetzt nennt er nur das Ergebnis, und das Feld bleibt, wie es ist.
  - Ein fremder Aufrufer konnte den Text eines anderen Worktrees in ein Feld stellen, dessen Hinweis noch den alten nannte, auch in eine Datei, die der Nutzer selbst geöffnet hatte. Beides ist jetzt `not-visible`.
- 2026-12-26, Prüfung der Leitung (`b3f96214`), zwei Befunde behoben:
  - Ein fremder Aufruf von `board.show-ticket-copy` konnte die Anfrage des Fensters überholen; das Feld blieb dann auf dem alten Worktree. Er zählt jetzt nicht mehr als Anfrage und liest nur neu, was das Feld zeigt. Test: `ticket-copy.test.ts`, in beiden Reihenfolgen.
  - `board.ticket-copy` nannte auch den Pfad einer Datei, die kein Ticket ist, etwa `src/a.txt`. Jetzt kommt `not-found`, auch für ein Ticket außerhalb des Boards.
