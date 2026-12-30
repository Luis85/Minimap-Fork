---
stage: verify
---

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
  - Beleg: test · `board-import-parity.test.ts`, `board-parity.test.ts`, `face-parity.test.ts` und `serve-core.board-import.test.ts` (`tests/unit/main/app/`) grün: dieselbe Übersicht, derselbe Plan und dieselben Dateien über Fenster und CLI · 13786790
- [x] Vor dem Bau ist je Eintrag am Dienst bestätigt, dass Einordnung und Stufe der Tabelle stimmen. Jede Abweichung steht mit Grund unter `## Comments`, und die Tabelle ist nachgeführt.
  - Prüfung: critical · Kommentar im Ticket; geänderte Zeilen der Tabelle im Diff · manual
  - Beleg: commit · Einordnung in Commit 72b11f88 vor dem Bau: Kommentar im Ticket und Nachtrag in der Tabelle; am 27.12. nach dem Merge am Dienst nachgelesen, Wirkung und Stufe gelten weiter · 72b11f88
- [x] Jede Operation nimmt die Umgebung vom Aufrufer oder als Argument (agenten-zugriff/54), läuft ohne Fenster und berührt nur Daten dieses Ordners.
  - Prüfung: critical · Test im Zusammenbau ohne Fenster und mit zwei Ordnern · manual
  - Beleg: test · `serve-core.board-import.test.ts` grün: zwei Ordner, kein Fenster, der fremde Ordner bleibt Byte für Byte gleich · 13786790
- [x] Lesende Operationen verlangen die Stufe der Tabelle, schreibende `control` im Ordner der Wirkung; ein Fehler antwortet mit einem geschlossenen Grund, und nichts bleibt halb geschrieben.
  - Prüfung: critical · Test je Art von Aufrufer und Stufe; Test mit einem Abbruch mitten im Schreiben · manual
  - Beleg: test · `board-import-parity.test.ts` grün: „Ansicht“, „Sehen“, „Steuern“, eigener Agent; Abbruch vor und mitten im Schreiben, eine Datei ohne Platz; dazu `entries.platform.test.ts` · 13786790
- [x] Was heute nur als Ereignis antwortet, antwortet als Ergebnis oder als Strom mit Momentaufnahme; ein Paar aus Beobachten und Abbestellen wird ein Strom.
  - Prüfung: standard · Test je betroffener Operation · manual
  - Beleg: test · `board-import-parity.test.ts` „legen dieselben Dateien an“ und `work-stream.test.ts` (`tests/unit/main/agent-api/`) grün: Stand, Änderungen, Ergebnis, Ende · 13786790
- [x] `workflowImport.choose` wird geteilt: Der Ordnerdialog bleibt beim Fenster, eine lesende Operation öffnet die Quelle nach ihrem Pfad (76). `survey`, `preview` und `run` nehmen den Pfad statt eines Tokens; `workflowImport.release` bleibt beim Fenster.
  - Prüfung: standard · Test: gleiche Übersicht und gleicher Plan über Fenster und CLI · manual
  - Beleg: test · `board-import-parity.test.ts` „dieselbe Übersicht und derselbe Plan“ sowie `workflow-import.test.ts` und `workflow-import-windows.test.ts` (`tests/unit/main/ipc/routes/`) grün · 13786790
- [x] Einen Pfad außerhalb der Umgebung und ihrer Worktrees nimmt die Operation nur von `owner` an (die Antwort seines Dialogs, wie E138 für `files`); jeder andere Aufrufer bekommt einen geschlossenen Grund.
  - Prüfung: critical · Test je Art von Aufrufer mit einem Pfad außerhalb · manual
  - Beleg: test · `import-service.test.ts` (`tests/unit/main/workflow/`), `board-import-parity.test.ts` und `serve-core.board-import.test.ts` grün: Client, Agent, Erweiterung; fehlender Ordner, Verweis nach draußen, Worktree; jeder Aufruf liest neu und hält nichts · 13786790
- [x] `workflowImport.run` antwortet als Strom mit dem Fortschritt (heute `workflowImport.progress`) und endet mit dem Ergebnis. Je Umgebung läuft ein Import; ein zweiter bekommt `busy`.
  - Prüfung: critical · Test: Fortschritt im Strom, zweiter Start `busy`, Abbruch mitten im Lauf · manual
  - Beleg: test · `board-import-parity.test.ts` „ein Import je Umgebung“ grün: Fortschritt im Strom, zweiter Start `busy` über Fenster und CLI, Abbruch mitten im Lauf · 13786790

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
- 2026-12-27, auf den gemeinsamen Stand (`bfbdef87c6`) gehoben, alle Kriterien dort neu belegt (`13786790`). Angepasst: `busy` hat im Katalog die Klasse `other`, weil ein Grund überall dieselbe hat. Der Strom, der von selbst endet, läuft durch die heutige Prüfung der Geräte. Ein gekoppeltes Gerät erreicht den Import nicht: Es bekommt nur Operationen mit eigener Sicht für Geräte. Am Tor geändert: `src/main/agent-api/operation-stream.ts` (Ende `finished` und `failed`) und `handlers.ts` (Eintrag der Handler).
- 2026-12-27, zwei Befunde behoben (`13786790`), je mit Test in `import-service.test.ts`, der ohne die Änderung scheitert:
  - Die Quelle eines Clients, Agenten oder einer Erweiterung blieb gehalten, bis die Umgebung schloss, und wurde nur beim ersten Aufruf gelesen. Jetzt hält der Dienst nur für ein Fenster, das sie selbst freigibt; für jeden anderen liest jeder Aufruf neu und gibt danach frei. Damit ist der Punkt „hält der Dienst je Aufrufer“ vom 26.12. überholt. Folge: Ändert sich eine Datei zwischen `board.preview-import` und `board.run-import`, gilt für sie der neue Stand; die Beschreibung der Operationen sagt es.
  - Der Befund nannte `templateFiles` als Lesen ohne Prüfung. Im Dienst stand das Feld gar nicht: Beim Speichern neuer Epics entschieden die Vorlagen, die der Aufrufer sieht, ob alte Prompts in `.minimap/workflow.json` bleiben. Ein Agent sieht die lokalen Vorlagen im Datenordner nicht und schrieb darum eine andere Datei als das Fenster. Der Import nimmt jetzt denselben Weg wie `board.save-config` (workflow-board/81): Minimap fragt die Vorlagen für sich. Kein Name und kein Text einer Vorlage geht an den Aufrufer.
- Frage (27.12.): Darf ein anderer als der Mensch mit `board.run-import` ein neues Ticket gleich mit `wontfix` anlegen? Die Zuordnung `statuses` lässt es zu, `board.move-ticket` nicht. Empfehlung: ja, so lassen. Der Import ändert kein vorhandenes Ticket, und ein in der Quelle abgelehntes Ticket käme sonst als offenes an. Gebaut ist es so.
- Nicht geprüft am 27.12.: E2E, die laufende App, `npm run budget`, Windows und macOS.
- 2026-12-27, Befund behoben (`88d4cc722`): Unter Linux las ein Import Minimaps Datenordner mit, wenn dessen Pfad unter der Quelle einen Namen mit zerlegtem Umlaut (NFD) trägt. Das Lesen fragte die Sperre mit dem Namen in NFC, die Sperre vergleicht mit dem der Platte. Jetzt gehen die Namen der Platte an die Sperre, nur das Ergebnis ist in NFC. Tests, die ohne die Behebung scheitern: `tests/markdown-source/conformance.ts` (Adapter und Ersatz) und `tests/unit/main/data-folder/import-source.platform.test.ts` (Lesen und Sperre zusammen). Die übrigen Aufrufer von `closedUnder` (Worktree vorbereiten, Suche des eigenen Agenten, Dateien der Provider) formen keine Namen um. Gelaufen nur unter Linux.
- 2026-12-27, mit agenten-zugriff/73 zusammengeführt: Eine Markdown-Datei, die auf der Liste „Dateien mit Zugangsdaten“ steht, liest beim Import nur der Besitzer ein (`inside` in `src/main/workflow/import-service.ts`). Für jeden anderen fehlt sie in Zahlen und Import wie eine aus Minimaps Datenordner, ohne eigenen Hinweis; `skipped` hätte dafür einen neuen Grund gebraucht. Test: `tests/unit/main/workflow/import-service.test.ts`.
- 2026-12-28, zwei Befunde (P3) aus der Prüfung der Leitung behoben, je mit Test in `import-service.places.test.ts`:
  - **Git-Ordner:** Ein anderer als der Besitzer las als Quelle auch `<Projekt>/.git/…` (nur `.md`). Jetzt ist das `outside-scope` (E330), auch in einem Worktree und in anderer Schreibung wie `.GIT`.
  - **Zugangsdaten mit Pfad:** Ein Muster wie `secrets/` traf auch `docs/secrets/`, und Ausnahmen als Pfad wirkten nicht. Jetzt fragt der Import dieselbe Regel wie jede andere Tür, je Datei ab der Umgebung und ihren Worktrees; ein eigenes Repository darunter zählt für sich. Führt ein Verweis mit gesperrtem Namen zur Quelle, zählt auch der genannte Pfad. Gefragt wird je Datei, damit eine Ausnahme in einem gesperrten Ordner gilt.
- 2026-12-28, drei Befunde (P3) der Prüfung dieser Behebung, ebenso behoben, je mit Test: Der Port `MarkdownSource` fragt jetzt selbst vor dem Lesen, mit dem Namen der Platte.
  - **Umlaute:** Ein zerlegt geschriebener Ordnername (NFD) führte in einem eigenen Repository an `secrets/` vorbei.
  - **Ohne Hinweis:** Gesperrte Dateien stehen auch dann nicht in `skipped`, wenn sie zu groß, kein Text oder ein Verweis sind, und zählen nicht zu den Grenzen des Imports.
  - **Dauer:** Gemessen wird nur ab den Ordnern, in denen die Quelle liegt, statt je Datei ab jedem Worktree.
- 2026-12-28, **Grenze** (Prüfung der Leitung): Ein beschädigter Worktree ohne `.git` unter der Quelle zählt nicht als eigenes Projekt; ein Pfad der Liste wie `secrets/` gilt dort nur ab dem Projekt darüber.
