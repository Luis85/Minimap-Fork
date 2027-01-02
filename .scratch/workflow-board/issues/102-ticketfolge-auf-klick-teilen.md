# 102: Die Ticketfolge auf Klick teilen

**What to build:** Nach dem Ordnen teilt ein Klick die neue Folge: Minimap committet und pusht nur diese eine Datei, damit auch Cloud-Sessions sie sehen.

**Type:** task

**Blocked by:** 101

**Status:** needs-triage

Plan: [Factories in Remote Control](../../remote-control/specs/factory-am-handy.md) · Verwandt: remote-control/327 (ohne Klick wird nichts committet), remote-control/314

**Anforderungen:** A10

Entschieden vom Nutzer am 1. Januar 2027 gegenüber dem Solution Architekten: „ja, auf Klick auch committen und pushen“. Gefragt war nach genau dieser einen Datei und nie automatisch.

**Vor dem Bau klärt der Solution Architekt:** Steht der Hauptordner auf einem geschützten `main`, scheitert der direkte Push. Dann braucht es einen festen Weg, etwa einen Pull Request nur für die Folge oder einen eigenen Branch. Ob das Teilen auch vom Handy geht, hängt an F1 im Plan, weil es nach außen wirkt (ADR 0053).

## Abnahmekriterien

- [ ] Der Commit enthält nur die Datei der Ticketfolge. Andere offene oder vorgemerkte Änderungen bleiben, wie sie sind.
  - Prüfung: critical · Test mit echtem Git, auch mit vorgemerkten Änderungen
- [ ] Vor dem Klick steht da, auf welchen Branch gepusht wird.
  - Prüfung: standard · Komponententest
- [ ] Lehnt der Server ab (geschützter Branch, neuerer Stand, kein Zugang), nennt Minimap den Grund. Es gibt keinen Force-Push und keinen stillen Umweg; die Folge bleibt lokal erhalten.
  - Prüfung: critical · Test mit echtem Git je Fall
- [ ] Ohne Git oder ohne Remote fehlt die Aktion, und Ordnen geht trotzdem.
  - Prüfung: critical · Test am Hauptprozess
- [ ] Nur der Mensch löst es aus, kein Agent und kein Lauf.
  - Prüfung: critical · Test je Art von Aufrufer

## Comments
