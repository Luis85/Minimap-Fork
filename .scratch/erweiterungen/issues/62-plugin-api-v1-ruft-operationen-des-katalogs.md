# 62: Plugin-API v1 ruft Operationen des Katalogs

**What to build:** Die zehn fachlichen Einträge der Plugin-API (`extensionApi.*`) haben keinen eigenen Handler mehr: Jeder ruft als Aufrufer der Art `plugin` die Operation des Katalogs, auf die er fällt.

**Type:** task

**Blocked by:** agenten-zugriff/48, 52, app-rahmen/122, sessions/72, workflow-board/67, workflow-board/68, dateien/93, dateien/94, workflow-board/72, git/08, agenten-zugriff/34

**Status:** needs-info — wartet auf die zweite Prüfung des Entwurfs

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 10 · Entscheidungen 80, 86, 97, 121, 128

**Anforderungen:** A3, A10

Einträge (10): `extensionApi.active`, `extensionApi.readFile`, `extensionApi.updateFile`, `extensionApi.sessions`, `extensionApi.startSession`, `extensionApi.tickets`, `extensionApi.writeTicket`, `extensionApi.settings`, `extensionApi.setSetting`, `extensionApi.gitState`. Ziel je Eintrag: [Tabelle](../../architecture/research/einordnung/c-erweiterungen.md), Gruppe ER-4 und Frage E2. `extensionApi.runCommand` bleibt ein Dienst der Plugin-API am Fenster. `extensionApi.loadData`, `saveData`, `log` und `extensionEvents.publish` werden Host-Dienste (57) und gehören nicht hierher. Die `navigate`-Operation „Dialog Neue Session öffnen“ baut kein Ticket der Sessions; dieses Ticket legt sie an (`sessions.*`, E146).

**Wartet auf die zweite Prüfung des Entwurfs:** erster [Bericht](../../architecture/research/einordnung/k-pruefung-host-dienste.md), Befunde 1 bis 14. Die Kriterien folgen dem überarbeiteten Entwurf; gebaut wird erst nach der zweiten Prüfung.

## Abnahmekriterien

- [ ] `extensionApi.active`, `readFile`, `updateFile`, `sessions`, `startSession`, `tickets`, `writeTicket`, `settings`, `setSetting` und `gitState` rufen je die Operation, die die Tabelle nennt; die Antwort ist die der Operation, und die Plugin-API hat dafür keinen eigenen Handler.
  - Prüfung: standard · Test je Eintrag: gleiche Antwort wie die Operation; Suche im Code: kein Fachdienst in `extension-api*.ts` · manual
- [ ] Jeder Aufruf kommt als Art `plugin` mit der Kennung der Erweiterung am Tor an (agenten-zugriff/48); eine Operation außerhalb des Manifests wird abgewiesen.
  - Prüfung: critical · Test mit einer Erweiterung unter `fixtures/` mit und ohne Recht im Manifest · manual
- [ ] Die Gurte der Einträge bleiben: `updateFile` verlangt den gelesenen Stand (`expect-required`, `blocked`), `writeTicket` den Hash.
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
