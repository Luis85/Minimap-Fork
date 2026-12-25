# 62: Plugin-API v1 ruft Operationen des Katalogs

**What to build:** Die zehn fachlichen Einträge der Plugin-API (`extensionApi.*`) haben keinen eigenen Handler mehr: Jeder ruft als Aufrufer der Art `plugin` die Operation des Katalogs, auf die er fällt.

**Type:** task

**Blocked by:** agenten-zugriff/48, 52, app-rahmen/122, sessions/72, workflow-board/67, workflow-board/68, dateien/93, dateien/94, workflow-board/72, git/08, agenten-zugriff/34, 95

**Status:** needs-info — der Entwurf hat die dritte Prüfung nicht bestanden (kein P0, drei P1); offen sind Entscheidungen des Nutzers

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 10 · Entscheidungen 80, 86, 97, 121, 128, 190, 212

**Anforderungen:** A3, A10

Einträge (10): `extensionApi.active`, `extensionApi.readFile`, `extensionApi.updateFile`, `extensionApi.sessions`, `extensionApi.startSession`, `extensionApi.tickets`, `extensionApi.writeTicket`, `extensionApi.settings`, `extensionApi.setSetting`, `extensionApi.gitState`. Ziel je Eintrag: [Tabelle](../../architecture/research/einordnung/c-erweiterungen.md), Gruppe ER-4 und Frage E2. `extensionApi.runCommand` bleibt ein Dienst der Plugin-API am Fenster. `extensionApi.loadData`, `saveData` und `log` laufen über die Dienste `profile` und `log`, `extensionEvents.publish` über das Feld `events` des Manifests und nicht als Dienst (E190); alle vier baut 75, sie gehören nicht hierher. Dieses Ticket ist der eine Weg für `files.*`, `settings.get` und `settings.set` der API v1 (E212); `settings.watch` und `platform.id` kommen über `services` (74, E189). Die `navigate`-Operation „Dialog Neue Session öffnen“ baut kein Ticket der Sessions; dieses Ticket legt sie an (`sessions.*`, E146).

**Wartet auf die dritte Prüfung des Entwurfs:** zweiter [Bericht](../../architecture/research/einordnung/m-zweite-pruefung-host-dienste.md), Befunde N1 bis N21. Die dritte Fassung der [Einordnung](../../architecture/research/einordnung/e-host-dienste.md) arbeitet sie und die Entscheidungen E209 bis E218 ein; die Kriterien folgen ihr. Die dritte Prüfung vom 25. Dezember 2026 hat die dritte Fassung nicht bestanden: kein P0, drei P1 zur zweiten Probe und zu zwei Vorschlägen, die der Nutzer entscheidet ([Bericht](../../architecture/research/einordnung/o-dritte-pruefung-host-dienste.md)). Gebaut wird erst, wenn sie geklärt sind und der Nutzer das Gate freigibt.

## Abnahmekriterien

- [ ] `extensionApi.active`, `readFile`, `updateFile`, `sessions`, `startSession`, `tickets`, `writeTicket`, `settings`, `setSetting` und `gitState` rufen je die Operation, die die Tabelle nennt; die Antwort ist die der Operation, und die Plugin-API hat dafür keinen eigenen Handler.
  - Prüfung: standard · Test je Eintrag: gleiche Antwort wie die Operation; Suche im Code: kein Fachdienst in `extension-api*.ts` · manual
- [ ] Jeder Aufruf kommt als Art `plugin` mit der Kennung der Erweiterung am Tor an (agenten-zugriff/48); eine Operation außerhalb des Manifests wird abgewiesen.
  - Prüfung: critical · Test mit einer Erweiterung unter `fixtures/` mit und ohne Recht im Manifest · manual
- [ ] Die Gurte der Einträge bleiben: `updateFile` verlangt den gelesenen Stand (`expect-required`, `blocked`), `writeTicket` den Hash. Die Sperre gilt dabei an der Dateioperation selbst für jeden Aufrufer der Art `plugin`, nicht nur in der Route der API (E212); die Funktion baut 57, die Tests an den Dateioperationen 74.
  - Prüfung: critical · Test je Grund · manual
- [ ] `settings` und `setSetting` erreichen nur die Schlüssel des Namensraums der Erweiterung; der Wert wird gegen das Manifest geprüft (52).
  - Prüfung: critical · Test mit einem fremden Schlüssel und einem ungültigen Wert · manual
- [ ] `startSession` ruft die `navigate`-Operation, die den Dialog „Neue Session“ im Fenster öffnet (Stufe `control`, E121), und antwortet ohne Fenster mit `no-window`; `active` ruft `view.windows`.
  - Prüfung: standard · Test im Zusammenbau mit und ohne Fenster · manual
- [ ] Bedient ein Kern ohne Fenster den Ordner (E80), antworten die Einträge wie die Operation und nicht mehr mit `not-open`.
  - Prüfung: standard · Test im Zusammenbau ohne Fenster · manual
- [ ] Die API v1 bleibt für bestehende Erweiterungen unverändert aufrufbar; die generierten Typen von `packages/extension-api` und `docs/erweiterungs-api.md` sind nachgezogen.
  - Prüfung: standard · Regeltest der generierten Typen; Test mit einer bestehenden Erweiterung unter `fixtures/` · manual

## Comments
