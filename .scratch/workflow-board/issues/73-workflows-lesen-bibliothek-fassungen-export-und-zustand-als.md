---
stage: verify
---

# 73: Workflows lesen: Bibliothek, Fassungen, Export und Zustand als Skill

**What to build:** Ein Aufrufer listet die Workflows einer Umgebung, liest Entwurf und veröffentlichte Fassungen, prüft einen Import-Text, bekommt einen Workflow als XML, Paket oder Markdown und sieht den Zustand des Workflows als Skill, ohne Fenster.

**Type:** task

**Blocked by:** agenten-zugriff/54, 79

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 4 · Entscheidungen 67, 76, 146, 107

**Anforderungen:** A2, A4, A5

Einträge (6): `workflows.inspect`, `workflows.exportFile`, `workflows.list`, `workflows.open`, `workflows.version`, `workflows.skillState`. Einordnung je Eintrag: [Tabelle](../../architecture/research/einordnung/a-board-workflows.md), Gruppe B6 und B8. Präfix der Operationen: `workflows.*` (E146). Abweichung von der Erhebung: `workflows.skillState` kommt aus B8 hierher, weil B8 sonst nur Operationen für den Menschen enthält (87). Die Interzeptoren der Workflows bleiben, wo sie sind; ihr Umzug zum Host-Dienst gehört zu erweiterungen/56.

## Abnahmekriterien

- [x] Jeder Eintrag der Gruppe ist eine Operation des Katalogs mit Wirkung, Stufe und Antwortform aus der Tabelle, oder er fällt auf die dort genannte Operation. Die Route des Fensters ruft denselben Handler durch das Tor; die CLI liefert gegen einen Kern ohne Fenster dasselbe Ergebnis.
  - Prüfung: standard · Test je Operation: ein Handler, Fenster und CLI, gleiche Antwort · manual
  - Beleg: test · tests/unit/main/app/workflow-parity.test.ts, serve-core.workflows.test.ts und tests/unit/main/ipc/routes/workflow-look-ups.test.ts · 2e7edce5
- [x] Vor dem Bau ist je Eintrag am Dienst bestätigt, dass Einordnung und Stufe der Tabelle stimmen. Jede Abweichung steht mit Grund unter `## Comments`, und die Tabelle ist nachgeführt.
  - Prüfung: critical · Kommentar im Ticket; geänderte Zeilen der Tabelle im Diff · manual
  - Beleg: commit · Kommentar „Einordnung und Stufe am Dienst bestätigt“ und Nachtrag B6 der Tabelle · 2e7edce5
- [x] Jede Operation nimmt die Umgebung vom Aufrufer oder als Argument (agenten-zugriff/54), läuft ohne Fenster und berührt nur Daten dieses Ordners.
  - Prüfung: critical · Test im Zusammenbau ohne Fenster und mit zwei Ordnern · manual
  - Beleg: test · tests/unit/main/app/serve-core.workflows.test.ts: zwei Ordner, kein Fenster · 2e7edce5
- [x] Ein Aufrufer unter der Stufe der Tabelle wird mit einem geschlossenen Grund abgewiesen; keine Antwort enthält ein Geheimnis (Schlüssel, Token).
  - Prüfung: standard · Test je Art von Aufrufer und Stufe · manual
  - Beleg: test · tests/unit/main/app/workflow-parity.test.ts (je Stufe, Export und Prüfung `sensitive`) und data-folder/entries.platform.test.ts (Agent und CLI); ein Geheimnis im Text eines Workflows bleibt lesbar (E316) · 74d723a5
- [x] `workflows.exportFile` liefert Text und öffnet keinen Dialog; den Speicherdialog führt weiter das Fenster.
  - Prüfung: standard · Test ohne Fenster: Text in der Antwort, kein Dialog · manual
  - Beleg: test · tests/unit/main/app/serve-core.workflows.test.ts: Text in der Antwort, kein Speicherdialog · 2e7edce5
- [x] `workflows.skillState` zeigt Zustand und Diff, schreibt nichts und antwortet ohne offene Umgebung mit `folder-not-open`.
  - Prüfung: standard · Test: kein geänderter Pfad unter `.claude/skills/` und `.agents/skills/` · manual
  - Beleg: test · tests/unit/main/app/serve-core.workflows.test.ts (keine geänderte Datei) und tests/unit/main/ipc/routes/workflow-look-ups.test.ts (`folder-not-open` im Fenster; für andere Aufrufer siehe Kommentar) · 2e7edce5

## Comments

### 26. Dezember 2026: Einordnung und Stufe am Dienst bestätigt (vor dem Bau)

Gelesen an `src/main/ipc/routes/workflows.ts` und `src/main/workflows/` (`library.ts`, `packages/index.ts`, `skills/view.ts`). Alle sechs Einträge lesen nur, keiner nimmt die Warteschlange des Projekts, und keiner liest das Profil: Gespeicherte Geheimnisse der Workflows erreicht darum keine der Antworten. Einordnung „lesend“, Stufe `see` und Antwortform „Ergebnis“ der Tabelle stimmen.

| Eintrag | Am Dienst | Operation |
| --- | --- | --- |
| `workflows.inspect` | Rechnet nur auf dem Text, berührt keine Datei. | `workflows.inspect` |
| `workflows.exportFile` | Liest Datei, Fassungen und Teilprozesse, gibt Text zurück. Den Speicherdialog führt die Oberfläche. | `workflows.export-file` |
| `workflows.list` | Liest jede Datei der Bibliothek. | `workflows.list` |
| `workflows.open` | Liest Entwurf oder Fassung nach dem Dateinamen. | `workflows.open` |
| `workflows.version` | Liest eine Fassung nach Kennung und Fassung. | `workflows.version` |
| `workflows.skillState` | Liest Bibliothek und beide Skill-Ordner, schreibt nichts. | `workflows.skill-state` |

Abweichungen:

- **`not-published` ist kein Grund der Operation.** Die Antwort trägt auch dann Werte: die Ordner, die sich entfernen lassen. Ein Grund am Tor trägt keine. Die Operation nennt dann `name: null`, `targets: []` und `removable`. Das Fenster bekommt weiter `not-published`.
- **`folder-not-open` gibt das Fenster, nicht das Tor.** Ohne offene Umgebung antwortet das Tor für jede Operation mit `environment-not-open`, bevor ihr Handler läuft (agenten-zugriff/47, 48). Ein zweiter Name dafür an einer einzelnen Operation wäre nie zu erreichen. Der Eintrag des Fensters behält `folder-not-open`.
- **`outside` heißt für Aufrufer `outside-scope`**, wie bei jeder Operation mit Dateien (agenten-zugriff/65). Das Fenster behält `outside`.
- **Der betroffene Eintrag** (`entry`) einer Ablehnung geht als Einzelheit `path: "/file"` hinaus, wenn die genannte Datei gemeint ist, sonst fehlt sie. Daraus setzt das Fenster seinen bisherigen Satz zusammen.

### 26. Dezember 2026: Gebaut, Grenzen und eine Frage

- **Frage: Soll `workflows.open` und `workflows.version` einen Workflow abweisen, in dessen Text jemand ein Geheimnis geschrieben hat?** Export und Prüfung weisen ihn mit `sensitive` ab, wie vorher im Fenster. Die beiden lesenden Operationen geben die Definition so, wie sie in `.minimap/workflows/` steht; dasselbe gilt für die Diffs in `workflows.skill-state`. Gespeicherte Geheimnisse (`workflowRuns.saveSecret`) liegen im Profil, und ein Workflow nennt sie nur beim Namen. Das vierte Kriterium bleibt darum offen; die Stufen, Export und Prüfung sind mit `workflow-parity.test.ts` und `data-folder/entries.platform.test.ts` belegt. Empfehlung: so lassen. Die Datei ist Projektinhalt wie ein Ticket, das `board.show` auch ungeprüft zeigt, und die Erkennung schlägt schon bei einem Feldnamen wie `token` an; ein Agent könnte dann einen harmlosen Workflow nicht lesen, den das Fenster zeigt.
- `token` und `removeToken` in `workflows.skill-state` sind Prüfsummen des gezeigten Stands, keine Zugangsdaten. Schreiben kann damit nur der Mensch (87).
- Bei `workflows.version` nennt `entry` im Fenster jetzt immer den Ordner der Bibliothek, auch wenn eine Fassung archiviert ist oder ihr ein Teilprozess fehlt. Die Sätze dazu nennen den Eintrag nicht, im Fenster ändert sich nichts.
- Eine Definition über der Grenze einer Antwort ist über CLI und MCP `reply-too-large`; das Fenster zeigt sie.
- Nicht geprüft: E2E und die laufende App. Das läuft am Ende des Pakets gemeinsam.
- Schon vor diesem Ticket rot, geprüft am Commit davor (25e97695): `tests/lint/wege-in-den-auftrag.test.ts`, drei Fälle zu `workflow-runs.ts` und `all.ts`.

### 26. Dezember 2026: Unabhängige Prüfung, ein Befund behoben

- Fehlten am Ordner der Bibliothek die Rechte oder hielt ihn ein anderes Programm, stand im Fenster nur „Das ging nicht.“. Die Operationen kennen dafür jetzt `no-permission` und `file-locked`; das Fenster zeigt wieder seinen alten Satz. Test: `tests/unit/main/ipc/routes/workflow-look-ups.test.ts`. Unter Windows nicht ausgeführt.
- **Entscheidung des Nutzers** (über die Leitung): Workflows bleiben lesbar, wie empfohlen und gebaut (E316).
