# Job 07: Backlog steuern

> Wenn ich Arbeit planen und verteilen will, will ich Features und Tickets anlegen, verschieben und daran Sessions starten.

`describe` je Use Case: `Backlog steuern › <Use Case>`. Bestand und Herkunft der Fälle: technik/212, `## Comments`.

## Ausgangslage

Aus Nordlicht (`seedFixtures`): Umgebung Nordlicht mit `README.md`, die beendete Session „Startseite entwerfen“ (`…0003`).

`ausgangslage.mjs` legt vor jeder Journey neu an:

- **Feature Alpha** unter `.scratch/alpha/` mit `spec.md` (Beschreibung „Erstes Feature.“) und drei Tickets im alten Format ohne Frontmatter: `01-eins.md` (resolved), `02-zwei.md` (ready-for-agent „— mit Kommentar“, blockiert durch #01, Kriterien a und b), `03-drei.md` (needs-info, blockiert durch #09, das es nicht gibt). In der Vorgabe der Spalten: #01 in „Geschlossen“, #02 in „Bereit“, #03 in „Klären“.
- **Einstellungen:** „Nur offene“ aus, Ansicht „Board“. `afterEach` setzt `workflowOpenOnly`, `workflowLayout`, `workflowTicketSession` und `workflowBugSession` auf den Stand davor zurück (über die App, der Hauptprozess liest `settings.json` nur einmal).
- `afterEach` löscht `docs/features/` und die lokale Workflow-Konfiguration im Profil (`profile/workflow.json`); `afterAll` löscht `.scratch/` und `.minimap/`.

Einzelne Journeys ergänzen: `sessions:` mit der laufenden Session im Frontmatter von `02-zwei.md` (Use Case 8), `.minimap/workflow.json` mit dem ersten Auftrag „langsamer Start“ (`claude --bg` gelingt dann ohne Terminal), eine laufende Session in `agents.json` (der Rahmen `nordlicht()` schreibt sie zurück), `docs/features/gamma/`.

## 1. Backlog überblicken

Datei: `backlog-ueberblicken.e2e.mjs`

- **Auslöser:** „Feature Backlog“ in der Seitenleiste, ein Feature öffnen, Filter und Ansicht wählen.
- **Ergebnis:** Die Tickets aus `.scratch/` stehen in ihren Spalten; „Nur offene“ und „Liste“ gelten in jedem Board und stehen in den Einstellungen.
- **Grenzen:** Dateisystem und Dateiwächter (Feature von außen), IPC, `settings.json` im Hauptprozess.

### Journey: Die Tickets aus .scratch stehen in ihren Spalten, und „Nur offene“ und die Liste gelten in jedem Board

1. Umgebung Nordlicht öffnen, „Feature Backlog“ wählen → Zeile Alpha mit „2 offen“, „1 blockiert“, „1 geschlossen“ (README-Bild `workflow-features`).
2. Feature Alpha öffnen → „Zwei“ in der Spalte „Bereit“.
3. „Nur offene“ einschalten → „2 von 3 Tickets · 1 geschlossen ausgeblendet“.
4. Feature Gamma von außen in `.scratch/` anlegen, zurück ins Feature Backlog → Zeile Gamma.
5. Feature Gamma öffnen → „Nur offene“ ist an.
6. Ansicht „Liste“ wählen → Tabelle „Tickets als Liste“.
7. Zurück zu Alpha → Liste mit #03 und #02, in der Reihenfolge der Spalten, ohne #01.
8. `settings.json` → `workflowOpenOnly: true`, `workflowLayout: "list"`.

## 2. Feature anlegen

Datei: `feature-anlegen.e2e.mjs`

- **Auslöser:** „Neues Feature“ im Feature Backlog, „Anlegen + Feature klären“.
- **Ergebnis:** Ordner mit `spec.md` und dem Ticket „Erstes Konzept“; eine Session klärt das Feature und hängt am Ticket.
- **Grenzen:** Dateisystem, Start im Terminal (nachgebautes `claude --bg` mit Rückfrage), IPC, Fenster (Vollbild und zurück).

### Journey: Das neue Feature liegt mit spec.md und erstem Ticket in .scratch, und eine Session hängt am Ticket

1. Umgebung Nordlicht öffnen, im Feature Backlog „Neues Feature“ → Dialog „Neues Feature“.
2. Name „Beta Ändern“ → „.scratch/beta-aendern/spec.md · issues/“.
3. „Anlegen + Feature klären“ → der Dialog schließt sich.
4. Dem Ordner vertrauen (j) → Session im Vollbild mit dem Chip „Ticket #01 aus Beta Ändern“.
5. Zurück → Board „Beta Ändern“, „Erstes Konzept“ im Eingang.
6. Dateien → `spec.md` mit `title: "Beta Ändern"`, `01-erstes-konzept.md` mit `sessions:`, ohne `stage`.

## 3. Ticket anlegen

Datei: `ticket-anlegen.e2e.mjs`

- **Auslöser:** „Neues Ticket“ im Board, mit Haken „Danach gleich eine Session am Ticket starten“.
- **Ergebnis:** Das Ticket liegt in `issues/` und steht im Eingang; die gestartete Session hängt daran.
- **Grenzen:** Dateisystem, `claude --bg` (nachgebaut), IPC, Fenster (Vollbild und zurück).

### Journey: Das neue Ticket liegt in issues/, und die gestartete Session hängt daran

1. Umgebung Nordlicht öffnen, Board Alpha → Spalte „Eingang“.
2. „Neues Ticket“, Haken für die Session → angehakt.
3. Titel „Direkt“, „Anlegen + Ticket bearbeiten“ → Session im Vollbild mit dem Chip „Ticket #04 aus Alpha“.
4. Zurück → Board mit den Details „#04 Direkt“.
5. → „Direkt“ im Eingang.
6. `04-direkt.md` → `sessions: ["…0009"]`, `needs-triage`, ohne `stage`.

### Abzweig: Scheitert die Verknüpfung am schreibgeschützten Ticket, holt „Erneut verknüpfen“ sie nach

Andere Grenze: Schreibfehler des Dateisystems, dazu der Start im Terminal mit Rückfrage.

1. Umgebung Nordlicht öffnen, Board Alpha → Spalte „Eingang“.
2. Ticket „Vier“ mit Session anlegen → der Dialog schließt sich.
3. `04-vier.md` schreibschützen, dem Ordner vertrauen → im Kopf der Session „Die Verknüpfung mit Alpha #04 ist gescheitert“.
4. `04-vier.md` → ohne `sessions:`.
5. Schutz aufheben, zurück ins Board → „Erneut verknüpfen“ in den Details.
6. „Erneut verknüpfen“ → `04-vier.md` mit `sessions:`, ohne `stage`.

## 4. Ticket durch die Spalten bewegen

Datei: `ticket-weiterschieben.e2e.mjs`

- **Auslöser:** In den Details eines Tickets Spalte wählen, Kriterien abhaken, „Ticket schließen …“, „Wieder öffnen“.
- **Ergebnis:** Das Ticket steht in der gewählten Spalte; die Datei trägt `stage`, Kriterien und Status, der Rest bleibt.
- **Grenzen:** Dateisystem (Schreiben über eine Temp-Datei), Dateiwächter, IPC.

### Journey: Das Ticket wandert nach „Bauen“, schließt sich und öffnet sich wieder, und die Datei folgt

1. Umgebung Nordlicht öffnen, Board Alpha → „Zwei“ in „Bereit“.
2. Ticket „Zwei“ öffnen → Details mit „mit Kommentar“ (README-Bild `workflow-ticket`).
3. Spalte „Bauen“ wählen → „Zwei“ in „Bauen“.
4. `02-zwei.md` → Frontmatter `stage: build` vorn, der Rest Zeichen für Zeichen unverändert.
5. Kriterien a und b abhaken → „Ticket schließen …“ ist frei.
6. „Ticket schließen …“ → Rückfrage „#02 schließen?“.
7. Schließen bestätigen → „Zwei“ in „Geschlossen“.
8. `02-zwei.md` → `**Status:** resolved`, `resolved_from:`, `- [x] b`.
9. „Wieder öffnen“ → „Zwei“ in „Bauen“.
10. `02-zwei.md` → `**Status:** ready-for-agent — mit Kommentar`, ohne `resolved_from`.

### Abzweig: Ist das Ticket schreibgeschützt, bleibt die Datei, und das Ticket nennt den Grund

Andere Grenze: Schreibfehler des Dateisystems.

1. Umgebung Nordlicht öffnen, Ticket „Zwei“ im Board Alpha → Spalte „Bereit“ gewählt.
2. `02-zwei.md` schreibschützen, Spalte „Nachprüfen“ wählen → „Speichern gescheitert“.
3. → Die Auswahl zeigt wieder „Bereit“.
4. `02-zwei.md` → unverändert, keine `.tmp` daneben.

### Abzweig: Hat sich die Datei von außen geändert, schreibt Minimap nichts und wendet die Änderung auf dem neuen Stand an

Andere Grenze: Änderung von außen über den Dateiwächter. Das Board hält neue Stände dafür an (`minimapHoldWorkflow`).

1. Umgebung Nordlicht öffnen, Ticket „Zwei“ im Board Alpha → Kriterium a offen.
2. `02-zwei.md` von außen ändern, Kriterium a abhaken → „… inzwischen geändert …“.
3. `02-zwei.md` → nur die Änderung von außen.
4. „Auf neuem Stand anwenden“ → `02-zwei.md` mit `- [x] a` und der Änderung von außen.

## 5. Datei an ein Ticket hängen

Datei: `datei-an-ticket-haengen.e2e.mjs`

- **Auslöser:** Eine Datei aus dem Explorer auf die Dateireferenzen eines Tickets ziehen oder einen Pfad eingeben.
- **Ergebnis:** Die Datei steht unter `references:` im Ticket und öffnet sich aus dem Ticket in der Vorschau.
- **Grenzen:** Ziehen im Fenster, Dateisystem, IPC, Vorschau.

### Journey: README.md hängt als Referenz am Ticket und öffnet sich in der Vorschau

1. Umgebung Nordlicht öffnen, Board Alpha, Reiter „Dateien“ → `README.md` im Explorer.
2. Ticket „Zwei“ öffnen → „0 verknüpft“.
3. `README.md` aufs Ticket ziehen → „1 verknüpft“.
4. `02-zwei.md` → `references: ["README.md"]`.
5. „Pfad eingeben …“, `docs/fehlt.md` hinzufügen → die Referenz trägt „fehlt“.
6. Referenz `docs/fehlt.md` entfernen → `02-zwei.md` wieder nur mit `README.md`.
7. Referenz `README.md` öffnen → Vorschau der Datei.

## 6. Session an einem Ticket starten

Datei: `session-am-ticket-starten.e2e.mjs`

- **Auslöser:** Start oder „Vorlage wählen …“ an der Karte eines Tickets.
- **Ergebnis:** Eine Session läuft am Ticket, das Ticket rückt in die Zielspalte; läuft schon eine, führt die Rückfrage zu ihr. Zurück führt ins Board.
- **Grenzen:** `claude --bg` und `claude agents` (nachgebaut), Dateisystem, IPC, Fenster (Vollbild und zurück).

### Journey: Die Session startet mit eigenem Auftrag am Ticket, und das Ticket rückt nach „Bauen“

1. Umgebung Nordlicht öffnen, Board Alpha → „Zwei“ in „Bereit“.
2. An „Zwei“ „Vorlage wählen …“ → „Session mit Vorlage starten“, „Für #02 Zwei“.
3. Den Auftrag durch „langsamer Start“ ersetzen → im Feld „Prompt“.
4. „Session starten“ → Session im Vollbild mit dem Chip „Ticket #02 aus Alpha“.
5. Zurück → Board Alpha, nicht das Raster (workflow-board/38).
6. → „Zwei“ in „Bauen“.
7. `02-zwei.md` → `sessions: ["…0009"]` und `stage: build`.

### Abzweig: Läuft schon eine Session am Ticket, führt die Rückfrage zu ihr und Zurück wieder ins Board

Andere Grenze: eine Session von außen (`claude agents`) und ihr Zustand nach fünf Sekunden.

1. Session „Startseite entwerfen“ im Hintergrund an #02 hängen, Board Alpha öffnen → „frei“ an „Zwei“.
2. Session an „Zwei“ starten → Rückfrage „#02 hat schon eine laufende Session“, Fokus auf „Zur Session wechseln“.
3. „Zur Session wechseln“ → Session im Vollbild mit dem Chip „Ticket #02 aus Alpha“.
4. Zurück → Board Alpha.
5. `02-zwei.md` → unverändert, keine zweite Session.

## 7. Workflow einrichten

Datei: `workflow-einrichten.e2e.mjs`

- **Auslöser:** „Workflow konfigurieren“ im Feature Backlog: Basisordner und Spalten ändern, speichern.
- **Ergebnis:** Das Feature Backlog liest Features aus dem neuen Basisordner, die Spalte trägt den neuen Namen, auch nach dem Wiederöffnen der Umgebung.
- **Grenzen:** Dateisystem (Basisordner, Konfiguration im Profil), IPC, Fenster schließen und wieder öffnen.

### Journey: Tickets aus dem eigenen Basisordner stehen in der umbenannten Spalte, auch nach dem Wiederöffnen

1. `docs/features/gamma/issues/01-g.md` (claimed) anlegen, Umgebung Nordlicht öffnen, „Workflow konfigurieren“ → Dialog.
2. Basisordner `docs/features` → „Ordner gefunden.“.
3. Spalte 4 in „Umsetzen“ umbenennen → im Feld.
4. Speichern → Zeile Gamma im Feature Backlog.
5. Feature Gamma öffnen → „G“ in „Umsetzen“.
6. Fenster schließen, Nordlicht wieder öffnen, Board Gamma → „G“ in „Umsetzen“.
7. `profile/workflow.json` → `docs/features`.

## 8. Ticket aus dem Session-Baum öffnen

Datei: `ticket-aus-dem-session-baum-oeffnen.e2e.mjs` (übernommen von technik/218, Fall 22b-b aus dem alten Fall 22b-session-baum-menue)

- **Auslöser:** Im Session-Baum (Reiter „Work“) Klick auf den Titel eines Tickets, „Ticket öffnen“ im Menü des Tickets oder seiner Session.
- **Ergebnis:** Das Board des Features zeigt die Details des Tickets.
- **Grenzen:** Dateisystem und Dateiwächter (`sessions:` im Ticket unter `.scratch/`), Sessions aus dem Hauptprozess, Menü „Gehe zu“ im Hauptprozess.

### Journey: Titel und „Ticket öffnen“ führen aus dem Session-Baum zu den Details des Tickets im Board

1. `02-zwei.md` nennt die laufende Session „Dateiliste überarbeiten“, Umgebung Nordlicht öffnen, Reiter „Work“ → Überschrift „Alpha › 02 Zwei“ im Baum.
2. Titel der Überschrift anklicken → Board Alpha mit den Details „#02 Zwei“.
3. → die Überschrift bleibt aufgeklappt.
4. **Gehe zu › Zurück zu den Sessions**, Rechtsklick auf die Überschrift → Menü „Ticket öffnen“, „Neue Session hier starten“, „Zuklappen“.
5. „Ticket öffnen“ → die Details „#02 Zwei“.
6. Zurück zu den Sessions, Rechtsklick auf die Session → „Ticket öffnen“ im Menü.
7. „Ticket öffnen“ → die Details „#02 Zwei“.
