---
stage: verify
---

# 94: Dateien schreiben: Speichern, Löschen, Fassungen und Prüfnotizen

**What to build:** Ein Aufrufer mit `control` speichert und löscht Dateien eines Ordners, exportiert Diagramme, verwaltet lokale Fassungen eines Dokuments und speichert Prüfnotizen.

**Type:** task

**Blocked by:** agenten-zugriff/54, workflow-board/68, 97

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 9 · Entscheidungen 76, 116, 126, 97, 107, 172, 267, 278

**Anforderungen:** A2, A4, A11

Einträge (6): `explorer.delete`, `preview.exportDiagram`, `preview.markdownHistory`, `preview.saveDocumentImage`, `preview.saveReviewNote`, `preview.save`. Einordnung je Eintrag: [Tabelle](../../architecture/research/einordnung/a-dateien.md), Gruppe D3. `explorer.delete` fragt nicht nach und kennt kein Feld `confirmed`; ohne `permanent` löscht es in den Papierkorb des Systems. Umbenennen, Verschieben und das Anlegen von Ordnern hat der Vertrag nicht; eine neue Datei entsteht über `preview.save` mit `expectedHash: null`.

## Abnahmekriterien

- [x] Jeder Eintrag der Gruppe ist eine Operation des Katalogs mit Wirkung, Stufe und Antwortform aus der Tabelle, oder er fällt auf die dort genannte Operation. Die Route des Fensters ruft denselben Handler durch das Tor; die CLI liefert gegen einen Kern ohne Fenster dasselbe Ergebnis.
  - Prüfung: standard · Test je Operation: ein Handler, Fenster und CLI, gleiche Antwort · manual
  - Beleg: test · Katalog, Fenster und Zugänge in `kernel-operations.test.ts`, `review-status.test.ts` und `face-parity.test.ts` (Vitest in CI bestanden) · 2c8ed6c023
- [x] Vor dem Bau ist je Eintrag am Dienst bestätigt, dass Einordnung und Stufe der Tabelle stimmen. Jede Abweichung steht mit Grund unter `## Comments`, und die Tabelle ist nachgeführt.
  - Prüfung: critical · Kommentar im Ticket; geänderte Zeilen der Tabelle im Diff · manual
  - Beleg: commit · Dienstprüfung unter Comments und Zuordnung der sechs Einträge in `architecture/research/einordnung/a-dateien.md` geprüft · 2c8ed6c023
- [x] Jede Operation nimmt die Umgebung vom Aufrufer oder als Argument (agenten-zugriff/54), läuft ohne Fenster und berührt nur Daten dieses Ordners.
  - Prüfung: critical · Test im Zusammenbau ohne Fenster und mit zwei Ordnern · manual
  - Beleg: test · Zwei Projektordner am Kern ohne Fenster in `serve-core.files-writing.test.ts` (Vitest in CI bestanden) · 2c8ed6c023
- [x] Lesende Operationen verlangen die Stufe der Tabelle, schreibende `control` im Ordner der Wirkung; ein Fehler antwortet mit einem geschlossenen Grund, und nichts bleibt halb geschrieben.
  - Prüfung: critical · Test je Art von Aufrufer und Stufe; Test mit einem Abbruch mitten im Schreiben · manual
  - Beleg: test · Stufen, Schreibfehler und Abbruch in `levels.test.ts`, `serve-core.files-writing.test.ts` und `file-writing.test.ts` (Vitest in CI bestanden) · 2c8ed6c023
- [x] Schreiben und Löschen gehen über den Port `environment-files` und nur innerhalb des Ordners; ein Pfad nach außen oder über einen Link antwortet mit einem geschlossenen Grund. `preview.save` schreibt nur über den geladenen Stand (`expectedHash`) oder mit `overwrite`.
  - Prüfung: critical · Test mit Pfaden nach außen, mit einem Link und mit veraltetem `expectedHash` · manual
  - Beleg: test · Links, fremde Pfade und Konflikte in `file-writing.test.ts` und `save.platform.test.ts` (Vitest in CI bestanden) · 2c8ed6c023
- [x] `preview.markdownHistory` wird je Aktion eine Operation (E116): `list` und `open` lesen ab `see`; `checkpoint`, `name`, `restore` und `remove` schreiben mit `control`.
  - Prüfung: standard · Test je Aktion und Stufe · manual
  - Beleg: test · Sechs Aktionen und reine Lesezugriffe in `levels.test.ts` und `markdown-history.test.ts` (Vitest in CI bestanden) · 2c8ed6c023
- [x] `preview.saveReviewNote` nimmt die Rolle (`user` oder `agent`) vom Aufrufer, nie aus einem Argument: `owner` schreibt als `user`, ein `minimap-agent` als `agent` und darf damit nur den Status `review` setzen. `external` schreibt als `user` mit seiner Stufe (E172).
  - Prüfung: critical · Test je Art von Aufrufer · manual
  - Beleg: test · Rollen in `review-status.test.ts`, `file-writes.platform.test.ts` und `serve-core.files-writing.test.ts` (Vitest in CI bestanden) · 2c8ed6c023
- [x] Für jeden anderen Aufrufer als `owner`, gleich mit welcher Stufe, geht jede Operation der Gruppe durch die Regel zu Minimaps Datenordner (agenten-zugriff/65; E267, E278) und schreibt oder löscht dort nichts, auch nicht über einen Ordner darüber (A11). Die lesenden Aktionen von `preview.markdownHistory` geben nichts daraus.
  - Prüfung: critical · Regeltest aus agenten-zugriff/65: je Operation eine Zeile mit Probe; Test: Löschen des Ordners über dem Datenordner wird abgewiesen, er bleibt unverändert · manual
  - Beleg: test · Regelproben zu elf Operationen in `entries.platform.test.ts` und Schutz der übergeordneten Ordner in `file-writing.test.ts` (Vitest in CI bestanden) · 2c8ed6c023

## Comments

- 2026-12-25 (Prüfung der Einordnung von #79, PLAN79-2): Das letzte Kriterium kam dazu. Bisher wies das Ticket nur Pfade außerhalb des Ordners ab; persönliche Whiteboards wären über ihren Pfad lesbar oder änderbar gewesen, sobald das Profil in der Umgebung liegt oder umgekehrt. Geschützt ist nur, was E267 nennt, nicht das übrige Profil. Die Prüfung baut 96, das vor 93, 97 und 94 kommt.
- 2026-12-25 (zweite Prüfung der Einordnung von #79): Die Art `plugin` bringt erst agenten-zugriff/48, das hier kein Blocker ist. Die Regel fragt darum nur, ob der Aufrufer `owner` ist: Jede spätere Art ist ohne weitere Änderung ausgeschlossen, und der Test umfasst die Arten, die es beim Bau gibt.
- 2026-12-25 (Art-Director, E278): Letztes Kriterium auf die eine Regel umgestellt (E278). Was vorher galt und was jetzt gilt, steht in [agenten-zugriff/65](../../agenten-zugriff/issues/65-minimaps-datenordner-bleibt-fuer-alle-ausser-dem-besitzer-zu.md). Es liegt über agenten-zugriff/54 vor diesem Ticket.

- 2027-01-02 (Dienstprüfung D3, PR #57 auf `22b4b5ae38`): Löschen, Diagrammexport, Dokumentbild, Prüfnotiz und Speichern ändern Dateien und verlangen `control`. Der Papierkorb braucht dieselbe Prüfung übergeordneter Ordner wie das endgültige Löschen. Die bisherige Fensterroute setzte für Prüfnotizen immer `user`. Jetzt folgt die Rolle E172. Bei den Fassungen schreiben checkpoint, name, restore und remove ins Profil. List und open dürfen ab `see` lesen. Wegen der bisherigen Bereinigung beim Lesen wird diese bis zum nächsten Schreiben aufgeschoben. Die Tabelle führt beide Gruppen getrennt. Die frühere Ausnahme für gelöschte Textdateien entfällt nach Rücksprache. Ein veralteter Stand löst auch dort einen Konflikt aus.

- 2027-01-02 (PR #57, Prüfung von `2c8ed6c023`). [Entwurf grün](https://github.com/Luis85/Minimap-Fork/actions/runs/53261228153) mit Typen, Format, oxlint, ESLint, fallow, Build, PTY, beiden Teilen der betroffenen Unit-Tests und 342 bestandenen E2E-Tests unter Linux. `npm run quality:change -- --base 22b4b5ae38` bestand nach Vereinfachung der Historie, der Bildablage und des Stufentests. Die lokale Abdeckung ist geschätzt. Die vollständige Freigabe und andere Plattformen sind nicht Teil des Entwurfs.
- [Erste Schnellprüfung](https://github.com/Luis85/Minimap-Fork/actions/runs/53259969465) mit `write-handlers.ts:21 Switch is not exhaustive` und `write-handlers.ts:74 Unsafe argument of type error`. Lokal meldete `check:fast` dazu TS18046 und TS2769. Die Variante prüft jetzt den Diagrammpfad. [Zweite Schnellprüfung](https://github.com/Luis85/Minimap-Fork/actions/runs/53260344790) mit `profile-inventory.testutil.ts(93,14): error TS2554: Expected 1 arguments, but got 0.` Das Inventar liest nun ausdrücklich ohne Bereinigung. Die CI bestätigte beide Korrekturen.
- Lokal bestand der Vergleich der Zugänge nach Korrektur des Beispieldokuments. Beim lokalen Lauf `node tests/e2e/run.mjs --affected=22b4b5ae38` scheiterte `raster-zwanzig-kacheln.e2e.mjs:147` mit 20 Sessions. Die [vollständige Linux-Stufe, Teil 1](https://github.com/Luis85/Minimap-Fork/actions/runs/53261228153/job/164944040194) bestand einschließlich dieses Falls. Die älteren lokalen Doppelläufe von `check:fast` und E2E wurden nach grüner CI beendet.
- Nach unabhängiger Prüfung decken fünf Abbruchtests den Zeitraum nach der Pfadprüfung und vor weiteren Änderungen ab. Eine bereits laufende Dateioperation endet noch. Der Systempapierkorb erhält einen geprüften Pfad. Auf Dateisystemen ohne Unterstützung für atomare Neuanlage kann das Anlegen scheitern. Die CLI liest große JSON-Objekte über die Standardeingabe. Für die lokale Verbindung gelten weiterhin 8 MiB je Anfrage einschließlich Base64.
- Der zusätzliche Test in `file-writes.platform.test.ts` führt den Rollenwechsel über das echte Tor aus. Mit `control` darf ein Minimap-Agent eine Notiz zur Prüfung übergeben. Er darf sie weder anlegen noch abschließen. Lokal bestanden alle acht Fälle dieser Datei.
