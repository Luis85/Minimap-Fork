# 84: Board: Anforderungen importieren

**What to build:** Ein Aufrufer öffnet eine Quelle für den Import von Anforderungen nach ihrem Pfad, rechnet Übersicht und Importplan und schreibt mit `control` Epics, Features und Tickets, ohne Fenster.

**Type:** task

**Blocked by:** agenten-zugriff/54, agenten-zugriff/38, 83, 76

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 4 · Entscheidungen 76, 116, 138, 146, 107

**Anforderungen:** A2, A4, A11

Einträge (4): `workflowImport.choose`, `workflowImport.survey`, `workflowImport.preview`, `workflowImport.run`. Einordnung je Eintrag: [Tabelle](../../architecture/research/einordnung/a-board-workflows.md), Gruppe B11. Präfix der Operationen: `board.*` (E146). Fensterprivat und in keiner Gruppe: `workflowImport.release`.

## Abnahmekriterien

- [x] Jeder Eintrag der Gruppe ist eine Operation des Katalogs mit Wirkung, Stufe und Antwortform aus der Tabelle, oder er fällt auf die dort genannte Operation. Die Route des Fensters ruft denselben Handler durch das Tor; die CLI liefert gegen einen Kern ohne Fenster dasselbe Ergebnis.
  - Prüfung: standard · Test je Operation: ein Handler, Fenster und CLI, gleiche Antwort · manual
  - Beleg: test · `board-import-parity.test.ts`, `board-parity.test.ts`, `face-parity.test.ts` und `serve-core.board-import.test.ts` (`tests/unit/main/app/`) grün: dieselbe Übersicht, derselbe Plan und dieselben Dateien über Fenster und CLI · 2c93ea43
- [x] Vor dem Bau ist je Eintrag am Dienst bestätigt, dass Einordnung und Stufe der Tabelle stimmen. Jede Abweichung steht mit Grund unter `## Comments`, und die Tabelle ist nachgeführt.
  - Prüfung: critical · Kommentar im Ticket; geänderte Zeilen der Tabelle im Diff · manual
  - Beleg: commit · Einordnung in Commit 72b11f88 vor dem Bau: Kommentar im Ticket und Nachtrag in der Tabelle · 72b11f88
- [x] Jede Operation nimmt die Umgebung vom Aufrufer oder als Argument (agenten-zugriff/54), läuft ohne Fenster und berührt nur Daten dieses Ordners.
  - Prüfung: critical · Test im Zusammenbau ohne Fenster und mit zwei Ordnern · manual
  - Beleg: test · `serve-core.board-import.test.ts` grün: zwei Ordner, kein Fenster, der fremde Ordner bleibt Byte für Byte gleich · 2c93ea43
- [x] Lesende Operationen verlangen die Stufe der Tabelle, schreibende `control` im Ordner der Wirkung; ein Fehler antwortet mit einem geschlossenen Grund, und nichts bleibt halb geschrieben.
  - Prüfung: critical · Test je Art von Aufrufer und Stufe; Test mit einem Abbruch mitten im Schreiben · manual
  - Beleg: test · `board-import-parity.test.ts` grün: „Ansicht“, „Sehen“, „Steuern“, eigener Agent; Abbruch vor und mitten im Schreiben, eine Datei ohne Platz; dazu `entries.platform.test.ts` · 2c93ea43
- [x] Was heute nur als Ereignis antwortet, antwortet als Ergebnis oder als Strom mit Momentaufnahme; ein Paar aus Beobachten und Abbestellen wird ein Strom.
  - Prüfung: standard · Test je betroffener Operation · manual
  - Beleg: test · `board-import-parity.test.ts` „legen dieselben Dateien an“ und `work-stream.test.ts` (`tests/unit/main/agent-api/`) grün: Stand, Änderungen, Ergebnis, Ende · 2c93ea43
- [x] `workflowImport.choose` wird geteilt: Der Ordnerdialog bleibt beim Fenster, eine lesende Operation öffnet die Quelle nach ihrem Pfad (76). `survey`, `preview` und `run` nehmen den Pfad statt eines Tokens; `workflowImport.release` bleibt beim Fenster.
  - Prüfung: standard · Test: gleiche Übersicht und gleicher Plan über Fenster und CLI · manual
  - Beleg: test · `board-import-parity.test.ts` „dieselbe Übersicht und derselbe Plan“ sowie `workflow-import.test.ts` und `workflow-import-windows.test.ts` (`tests/unit/main/ipc/routes/`) grün · 2c93ea43
- [x] Einen Pfad außerhalb der Umgebung und ihrer Worktrees nimmt die Operation nur von `owner` an (die Antwort seines Dialogs, wie E138 für `files`); jeder andere Aufrufer bekommt einen geschlossenen Grund.
  - Prüfung: critical · Test je Art von Aufrufer mit einem Pfad außerhalb · manual
  - Beleg: test · `import-service.test.ts` (`tests/unit/main/workflow/`), `board-import-parity.test.ts` und `serve-core.board-import.test.ts` grün: Client, Agent, Erweiterung; fehlender Ordner, Verweis nach draußen, Worktree · 2c93ea43
- [x] `workflowImport.run` antwortet als Strom mit dem Fortschritt (heute `workflowImport.progress`) und endet mit dem Ergebnis. Je Umgebung läuft ein Import; ein zweiter bekommt `busy`.
  - Prüfung: critical · Test: Fortschritt im Strom, zweiter Start `busy`, Abbruch mitten im Lauf · manual
  - Beleg: test · `board-import-parity.test.ts` „ein Import je Umgebung“ grün: Fortschritt im Strom, zweiter Start `busy` über Fenster und CLI, Abbruch mitten im Lauf · 2c93ea43

## Comments

- 2026-12-25 (Einordnung von #284): Kein neues Kriterium. `run` legt „Ohne Feature“ jetzt über `ensureWithoutFeature` an, denselben Weg wie ein Ticket ohne Feature; dass beide zugleich nur einen Ordner ergeben, prüft 72. Name und Text kommen in der Sprache der App, die der Handler ohne Fenster selbst kennen muss.
- 2026-12-26, vor dem Bau am Dienst bestätigt: Wirkung und Stufe aller vier Einträge stimmen. Kennungen stehen im Nachtrag „Umzug der Gruppe B11“ der [Tabelle](../../architecture/research/einordnung/a-board-workflows.md). Abweichungen mit Grund:
  - `workflowImport.run` ist ein Strom, der von selbst endet. Das kennt der Katalog noch nicht: Bisher endet ein Strom nur, wenn ihn jemand abbestellt oder die Umgebung schließt. Die Quelle eines Stroms bekommt darum ein Ende „fertig“.
  - Das Ereignis `workflowImport.progress` bleibt als Übersetzung für das Fenster, das den Import startete. Folgte die Oberfläche dem Strom selbst, müsste sie den Pfad der Quelle kennen, und den bekommt sie nach der Spec des Imports nie.
  - Die Quelle hält der Dienst je Aufrufer: je Fenster, Client, Agent oder Erweiterung eine. Woran er ihn erkennt, liest er aus dem Aufrufer, nie aus der Eingabe.
- 2026-12-26, gebaut (`2c93ea43`):
  - Bricht der Aufrufer ab, bevor der Plan geschrieben wird, ist nichts entstanden. Danach schreibt der Import zu Ende, auch wenn niemand mehr zuhört: Jede Datei ist ganz, und Verweise zwischen Tickets zeigen auf Dateien, die es gibt. So lange ist jeder weitere `busy`.
  - Das Ergebnis im Strom nennt höchstens rund 768 KB Einträge und zählt den Rest in `omitted`. Das trifft nur Importe mit Tausenden sehr langer Pfade; dann zählt auch der Dialog im Fenster zu wenig angelegte Dateien.
  - Ein Fenster, das schon beim Ordnerdialog schloss, löst kein Lesen mehr aus. Zeigt es nach dem Dialog einen anderen Ordner, gilt die Wahl als abgebrochen.
  - Der Aufrufer `owner` trägt jetzt die Kennung seines Fensters, damit zwei Fenster einander keine Quelle freigeben. Über Rechte sagt sie nichts.
  - Liest ein anderer als der Besitzer eine Quelle, in der Minimaps Datenordner liegt, fehlen dessen Dateien, ungezählt.
- Grenze: Zwischen Prüfen und Lesen des Pfads kann jemand mit Schreibrecht in der Umgebung einen Ordner darüber gegen einen Verweis tauschen. Gelesen wird der aufgelöste Pfad; ganz schließt das erst ein Port, der in einem Griff auflöst und liest.
- Nicht geprüft: E2E, die laufende App, `npm run budget`, Windows und macOS. Rot blieben `package-sources`, `open-environment.platform` (dieser Container: altes Git, läuft als root) und `tests/lint/wege-in-den-auftrag.test.ts` wie bei 82.
