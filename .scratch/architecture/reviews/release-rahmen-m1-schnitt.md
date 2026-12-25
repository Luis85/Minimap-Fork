# Freigabeprüfung am Schnitt: M1 des App-Rahmens

## Letzte Nachprüfung: `bee4e796d27995f3b5687cf65bb4d0de10d498bd`, freigegeben

`4881e884f` mit `main` `b7c74b58d` (#381, Ordner für erzeugte Dateien), sonst nichts. Drei neue, nur lesende Prüfer am Unterschied; `Entwurf grün`, Lauf 51856718776 (Linux), auf genau diesem Commit; Review „mergebar“.

| Prüfer | Urteil | Womit |
| --- | --- | --- |
| Produkt | **frei** | 31 Dateien geändert, keine unter `src/` oder `packages/`; Tickets unberührt; `npm run clean` gelesen und ohne `--apply` gefahren |
| UX | **frei** | am Diff: Oberfläche unverändert. Der Rahmen-Teil ändert keine Farben oder Stile, hell und dunkel bleiben gleich; darin nicht eigens gestartet |
| Architektur | **frei** | Merge ohne Verlust (alle sieben Regeltests beider Seiten), Ausnahmelisten unverändert, 169 Tests grün |

**Technische Prüfung:** frischer Klon, `npm ci`; `check:push -- --voll` grün bis auf `oxlint` (Speicher), allein grün. `check:fast -- 4881e884f` fuhr fast die ganze Suite, weil #381 `package.json` ändert: 57 von 39.587 rot; ohne Git-Variablen und einzeln bleiben 50 in 14 Dateien. Sie hängen an dieser Maschine; nachgewiesen sind Git 2.43, Root-Konto und fehlendes `ssh-keygen`, nicht jeder Fall wurde einzeln verfolgt. Die CI fuhr auf demselben Commit dieselben 39.587 Fälle: keiner rot. Alle 17 lokal roten Dateien stehen im Protokoll dieses Laufs und sind dort grün, einzeln abgeglichen: eine Grenze der Prüfmaschine. `kit:build` ohne Änderung, `wertstrom:spur` Exit 0, keine Laufdateien, Push vorwärts `da8824a49..bee4e796d`.

**Neue Befunde, alle P2:**

| Nr. | Befund | Stelle |
| --- | --- | --- |
| REL-134 | Anleitung legt die Seite des Leitstands außerhalb des Worktrees ab, die neue Regel verlangt `artifacts/tmp/` | `docs/howto/leitstand.md:27`, `.claude/skills/factory/SKILL.md:87` |
| REL-135 | Prüfer sollen Probedateien außerhalb des Repositorys ablegen, gleicher Widerspruch; eher eine Ausnahme in der Regel | `.claude/workflows/factory-review.js:11` |
| REL-136 | Schon in `main`: `npm run clean` beurteilt einen Ordner nach seinem eigenen Datum, tiefer liegende neue Dateien zählen nicht | `scripts/lib/generated-files.mjs`, `entriesOf` |
| REL-137 | Schon in `main`: `pr-report` schreibt nach `dist/`; `build/licenses/` fehlt in der Liste von `clean` | `.claude/skills/pr-report/report.mjs:110`, `GENERATED_ROOTS` |

## Prüfung am ersten Schnitt `4881e884f`, überholt

Geprüfter Commit: `4881e884f2cba18294066472a1aea9ae758363b2` (25. Dezember 2026), der Unterschied zum Zwischenstand `1e693326ddcdea2cac214b92d387f2ffd2b2636b` und der Rahmen-Teil gegenüber dem Umbau `4576046ce26124dd54c3928e0c73a1d461f89d09`. Drei neue, nur lesende Prüfer. Bilder liegen nur auf der Prüfmaschine. Review frei: `meilenstein-m1-rahmen.md` auf `pr-369/reviews`. CI: `Entwurf grün`, Lauf 51847586278 (Linux), auf genau diesem Commit.

| Prüfer | Urteil | Womit |
| --- | --- | --- |
| Produkt | **frei** | elf Tickets am Code und an 1757 Tests; App nicht gestartet |
| UX | **frei** | laufende Dev-App unter Linux (Xvfb), Maus, Tastatur und Ziehen; Native Menüs über einen Ersatz |
| Architektur | **frei** | eigene Zählung der Listen, Vergleich des Merges, 281 Tests |

### Was die Prüfer selbst gesehen haben

- **Listen:** 357 Importe des Rahmens in Bereiche, gelistet 357. Der eine neue kam mit #333 aus `main`, gedeckt durch die Entscheidungen 80 und 122. Der Import der Releases ist gelöst statt eingetragen (129). REL-63 und REL-77 sind damit erledigt.
- **Importeure der Rahmen-Stores:** 539, davon 498 gelistet und 41 aus `main` nur gemeldet; die Sperre kommt mit Ticket 25 (127).
- **A21:** Der Rahmen entfernt oder ändert gegenüber `main` keine `expect(`-Zeile; 22 stammen aus dem Umbau (das Review zählt 18, anders gezählt).
- **Tickets 03, 04, 07, 16 bis 20, 73 bis 75:** alle Haken halten am Code. Ticket 20 zog drei von fünf Dateien um, das sagt es offen (Entscheidung 81).
- **Stufe 1:** kein Code davon im Stand; ADR 0060, Glossar und Zielarchitektur kennzeichnen sie als geplant.
- **Sichtbar für den Nutzer:** Der Fokus kehrt nach Dialogen zum Auslöser zurück; im Terminalfeld geht er ans Terminal, nach dem Anlegen eines Whiteboards ans Board. Sonst keine beabsichtigte Änderung, keine unbeabsichtigte gefunden.
- **In der App:** 13 Seiten, Verlauf, Tabs, Teilen, rund 20 Dialoge, Ziehen in Feld, Rand, Ticket und Terminal, Suche, Alt allein, Shell, 720 px Breite; keine Fehler in der Konsole.

### Befunde, alle P2

| Nr. | Befund | Stelle |
| --- | --- | --- |
| REL-126 | Der Merge hat einen Verweis still zurückgedreht: ADR 0060 liege „noch auf dem Branch“ | `.scratch/page-widgets/specs/page-widgets.md:71`, auch Zeile 5 |
| REL-127 | ADR 0060: Kopf nennt Entscheidungen bis 128, es fehlen 129 bis 131; „356 Stellen“ ohne Commit; „ein Wechsel des Tabs fragt nie“ ohne die Übergangsregel aus 121 | `docs/adr/0060-app-rahmen-als-reine-huelle.md` |
| REL-128 | Diagramm sagt „im Bau“, Tabelle „geplant“; „geplant“ stimmt | `docs/architecture.md`, „App-Rahmen und Ansichten“ |
| REL-129 | Plan nennt den Entwurf noch „Vorschlag für G5, kein beschlossener Vertrag“ | `app-rahmen-als-huelle.md:5` und `:125` |
| REL-130 | Akte sagt „Code ändert er noch nicht“, Stufe `refinement` | `.minimap/pull-requests/pr-feature-app-rahmen-als-huelle-6344940.md` |
| REL-131 | Ticket 62 nennt `whiteboard.board-editor` nicht; Ticket 74 nennt nicht, dass N und / im Board nach einem Dialog aus der Seitenleiste nicht greifen | Tickets 62, 74 |
| REL-132 | Fokus auf `body`: nach „Prototyp erstellen …“ im Studio (im Kommentar zu 74 offen) und nach dem ersten Release | Studio, Releases; der Rahmen ändert dort nichts |
| REL-133 | Aktives Feld mit ✕ schließen: Fokus auf `body`, das nächste Zeichen geht verloren. Laut Codevergleich schon in `main`; Ticket app-rahmen/144 | `closePane`, jetzt in `view-panes.ts` |

Bekannt und in `main`: Ticket 77 (Dialog aus einem Menü), terminal/82, terminal/83.

### Technische Prüfung auf genau diesem Commit

Frischer Klon, `npm ci`: `check:push -- --voll` und `check:fast -- 4576046ce` (13.252 Tests grün) endeten zuerst mit Exit 1, weil daneben die App lief: `oxlint` ohne Speicher beendet, `feste-texte.test.ts` an der Zeitgrenze. Beide allein wiederholt: grün. Der Merge-Koordinator meldet `check:push -- --voll` auf demselben Commit als grün. `kit:build` ändert nichts, `wertstrom:spur` Exit 0, keine Laufdateien. `main` `b26e44f0d` und der Branch von #357 (`da8824a49`) sind enthalten.

### Zwischenfall beim UX-Prüfen

Die App startete nach „New feature“ von selbst eine Session, einmal mit dem echten `claude` der Prüfmaschine statt mit dem nachgebauten: gut eine Minute, im Beispielordner. Der Prüfer hat sie beendet und ihr Protokoll gelöscht; danach lief nur noch der Nachbau. Sessions des Nutzers waren nicht betroffen.

### Nicht geprüft

macOS, Windows, das gebaute Paket, echte Sessions, Screenreader, Ziehen in den Composer der rechten Leiste, Teilen per Tastenkürzel, Coverage und volles ESLint auf diesem Commit, `CI grün` am bereiten Pull Request.
