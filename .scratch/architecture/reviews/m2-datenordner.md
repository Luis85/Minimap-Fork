# agenten-zugriff/65: Minimaps Datenordner bleibt zu

Geprüft: `92be300e8d7d74a1402592ff0dd8bab73d6f6bb4` (`pr-369/agenten-zugriff-65`), gemergt in `stand-m3` `b330f4bc94928b63b58ab00c3e1ce2e4c3b24059`, 26. Dezember 2026. Ein unabhängiger Prüfer mit eigenen Proben am echten Dateiadapter (Linux); jeden P1 habe ich danach am Code nachgelesen, die Proben nicht wiederholt.

**Urteil: hält** wegen M2-68 bis M2-73. Den Schnitt „Kern ohne Fenster“ berührt das nicht, 65 liegt nur in `stand-m3`.

Dicht waren: Ketten von Verweisen, Verweise ins Leere, fehlende Ziele, Nachbar mit gleichem Namensanfang, Löschen eines Ordners darüber, Verweis aus der Sandbox hinaus, Suche samt Zahl der Treffer. Der Handkonflikt in `src/main/agent-api/board/handlers.ts` ist richtig gelöst, beide Seiten sind erhalten. Keine Erwartung wurde schwächer.

## P1, owner umbau

**M2-68: Ein Verweis, zwischen Frage und Zugriff getauscht, öffnet den Datenordner** (nachgestellt)
- `src/main/data-folder/view.ts` fragt erst die Regel, dann löst der Port den Pfad neu auf. Nur `update` und `createExclusive` fragen noch einmal.
- Gezielter Tausch: `readText`, `readBytes`, `list` geben Inhalt und Namen heraus, `writeText`, `makeFolder` und `remove` ändern den Datenordner. Als Rennen gab `read_file` in 810 von 32 488 Aufrufen den geheimen Inhalt.
- P1 und nicht P0: Es braucht einen zweiten Prozess, der im Projekt Verweise setzen darf. Einer mit vollem Leserecht des Kontos gewinnt nichts, einer, der nur ins Projekt schreiben darf, schon.
- Vorschlag: Der Port löst einmal auf, prüft genau dieses Ziel und öffnet genau dieses. Nachträglich noch einmal fragen genügt nicht sicher.

**M2-69: Der Werkzeugsatz `extensions` schreibt über einen Verweis in eine andere installierte Erweiterung** (nachgestellt)
- `ownFolder` in `src/main/data-folder/rule.ts:71` prüft nur, ob das Ziel direkt unter `extensions/` liegt. Zeigt `.minimap/extensions/meine` auf `<Datenordner>/extensions/andere`, legt `scaffold_extension` dort Dateien an.
- Kriterium 2: offen bleiben nur die drei Ausnahmen. Vorschlag: den Ordner ohne Folgen auflösen, ein Verweis ist nie der eigene.

**M2-70: Ein Dienstschritt eines Workflows schreibt in den Datenordner** (nachgestellt)
- `createServiceExecutor` in `src/main/app/workflow-actors.ts:198` bekommt die ungefilterten Dateien, `writeLocal` in `src/main/workflows/services/local.ts` legt das Ziel an. Es steht in der BPMN-Datei, die ein Agent schreiben kann. Der Weg fehlt in beiden Tabellen des Tickets.
- Vorschlag: `agentView(files)` hineingeben, Zeile und Probe ergänzen.

**M2-71: Ereignisse nennen dem Haupt-Teil einer Erweiterung Namen aus dem Datenordner** (`files.changed` nachgestellt, `ticket.*` und `since` gelesen)
- `visible` in `src/main/ipc/routes/events.ts:43` lässt für den Erweiterungs-Host alles durch. Kriterium 4 (Ströme nennen nichts) und 5 (Haupt-Teil nicht).
- Vorschlag: gesperrte `folder` und `ticket` weglassen, live und in `since`; `events` der API v1 in den Regeltest aufnehmen.

**M2-72: `view.show` nennt den Ordner eines gesperrten Features** (nachgestellt)
- `pathsOf` in `src/main/agent-api/view/private-files.ts:15` prüft beim Board nur `ticket`, nicht `feature`. Für `view.capture` ist dieselbe Lücke wahrscheinlich, aber nicht ausgeführt.

**M2-73: Der Regeltest der Wege lässt neue Wege durch** (nachgestellt)
- Grün blieben: `readText` destrukturiert und dann in einen Auftrag gesetzt; lesen und mit `createExclusive` in einen Worktree schreiben; `agentView` nur in `ticketAt` (`start-files.ts:31`) entfernt. Kriterium 8 verlangt, dass eine neue Stelle ihn rot macht; der Kopf nennt diese Grenzen nicht.

## P2, owner umbau

- **M2-74:** Der Titel eines gesperrten Tickets geht beim Start im Dialog als Name der Session mit (`src/renderer/src/stores/workflow-board.ts:209`, `:263`; gelesen).
- **M2-75:** Liegt die Umgebung in einem Unterordner des Repositorys, vergleicht `closedInRepository` mit der falschen Wurzel (`wire-reviews.ts:115`; Teil nachgestellt, der Weg dorthin nicht verfolgt).
- **M2-76:** In einer Umgebung im Datenordner sind Workflows, Vorlagen, PR-Akten, Agentenprofile, Studio und Inbox auch für den Nutzer leer. Das deckt die Regel zum Empfänger, `docs/breaking-changes.md` nennt es nicht.

## Nicht geprüft

macOS und Windows, laufende App samt Bild von `view.capture`, `mcp-server-mode.platform.test.ts`, Handy und Remote Control im Einzelnen, Browser-Tabs des Studios, Kostenseite.

## Nachprüfung der Behebungen (76bdfb25b13fe50d2c00e787c8d724dfb5e2a38d)

**Stand:** Unter Linux sind M2-68 bis M2-73, M2-75 und M2-76 behoben. Die Behebung ist mergebar. Das Paket hält nur noch wegen M2-83, bis der Nutzer die Grenze annimmt oder ablehnt.

- **M2-68, Linux:** Ein zweiter Prozess tauschte ohne Pause Ordner gegen Verweise. In 34.000 Aufrufen von `read_file` kam nichts Gesperrtes heraus (vorher 810 Treffer in 32.488), und Schreiben, Anlegen, Löschen und Kopieren änderten im Datenordner nichts.
- **M2-83 (P1, Entscheidung nötig):** macOS und Windows nehmen `watchedDoor`, denn Node hat kein `openat`. Unter Linux gefahren, änderte `writeText` bei 4.000 Aufrufen mindestens zehnmal etwas im Datenordner, `createExclusive` neunmal bei 3.000, und `list_dir` nannte viermal in 6.000 Aufrufen einen fremden Namen. Dateiinhalte kamen nicht heraus (0 von 30.000). Zum Schreiben genügt ein einziger Tausch nach der ersten Prüfung. Voraussetzung ist ein zweiter Prozess, der im Projekt Verweise setzen kann. Ohne Sandbox kann der meist auch selbst in den Datenordner schreiben. `door.ts`, `docs/architecture.md` und ein Kommentar im Ticket nennen die Grenze, „Nicht abgedeckt“ und Kriterium 3 nicht. Empfehlung: Grenze annehmen und dort eintragen.
- **M2-74 (P2, teilweise):** Der Start am Ticket ist behoben. `startBoardSession` in `src/renderer/src/stores/workflow-board.ts` fragt nicht nach `closedForAgents`; Name und Prompt nennen den Titel aus einer gesperrten `spec.md`. Nur gelesen: Start am Epic und der Text aus dem Vorlagendialog ebenso.
- **M2-84 (P2, nur gelesen):** `copy` in `guarded-git-files.ts` löst das Ziel nach `makeFolders` neu auf und prüft es nicht noch einmal gegen den Worktree. Ein Tausch genau dort lenkt die Kopie an einen anderen offenen Ort, nie in den Datenordner.

**Läufe** (mit `stand-m3` `8a920244ba` zusammengeführt): Typen, Regeltests, `quality:static` und `quality:change` grün. Unit-Tests: rot sind die auf dieser Maschine bekannten Fälle, dazu vier in `conformance-guarded` und einer in `MarkdownEditor.suggestions`. Ohne die Sonderrechte von root sind beide Konformitäten grün, und `MarkdownEditor.suggestions` ist allein grün. Echtes macOS und Windows sind nicht gefahren.

**E2E:** 66 von 67 grün. Rot ist `erweiterungen-vertrauen` nach dem Neustart, der bekannte wackelige Fall M2-61: fünfmal wiederholt, viermal grün. Der Merge in `stand-m3` (`db337efd718164c42ee61228cc94dc8b7497d855`) ist inhaltsgleich mit dem geprüften Stand.

## Nachtrag zu M2-74 und M2-84 (409b33b115ea9ad91cca6f6ee134d19da83fdfd6)

**Mergebar, beide erledigt.** Start am Feature, am Epic und der Text im Vorlagendialog fragen vorher und nennen sonst Ordnername oder Kennung. Die Kopie prüft ihren Zielordner nach `makeFolders` erneut; ohne diese Zeile scheitert der neue Test. Gefahren auf `stand-m3` `2baa9cb7c1c6448b8859846714a56b477681683e` (Merge nachgerechnet, gleich): Typen, Regeltests, `quality:static` und `quality:change` grün. Unit-Tests der betroffenen Ordner auf `409b33b11`: 3389 grün, 6 rot, nur die Fälle, die an root liegen. Benannte Grenze: `{{epic-titel}}` an einem offenen Ticket, wenn nur die Konfiguration des Boards gesperrt ist.

**M2-85 (P1), erledigt mit `172feeb4df7074672cfc3a0edbcea7f950b1b97f`** (Funktion geteilt, dieselben Aufrufe und Zusicherungen, Test und Typen grün, `quality:health` nennt sie nicht mehr)**:** `script` in `tests/unit/main/agent-inbox/data-folder.platform.test.ts:39` liegt über der Schwelle von `quality:health` (Deckel 0). Dateien unter `tests/` misst das Werkzeug nie mit Coverage, wie bei M2-77. Auf einem Entwurf läuft die Prüfung nicht, ein bereiter Pull Request wäre rot. Behebung: Funktion teilen.

**Nachtrag E2E:** Im ersten Lauf (67 Fälle) fehlten die Eigenschaften, weil der Filter keine Datei traf. Auf `stand-m3` `4de595eb8867aae43b5ad2a67765bbbbd8bc0eb5` sind alle Eigenschaften (auch die ohne Fenster) und die Jobs 04, 07 und 16 grün, 148 von 148.
