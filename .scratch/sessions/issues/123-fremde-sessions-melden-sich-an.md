# 123: Fremde Sessions melden sich an

**What to build:** Der Nutzer lässt ein fremdes Programm einmal je Projekt zu. Danach meldet sich jede Session dieses Programms über MCP selbst an, erscheint mit Namen in der Liste und beginnt mit Lesen.

**Type:** task

**Blocked by:** 122, agenten-zugriff/44

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 5, [Paket 20](../../architecture/pakete/20-session-kern-zielbild.md) Schritt 8 · Entscheidungen 373, 380, 381

**Anforderungen:** A9, A11, A23, A28

**Entwurf:** Der Entwurf kommt vom UX Designer, bevor gebaut wird.

Fremde Sessions findet Minimap heute nur durch Abfragen (`src/main/sessions/activity.ts`, Listen der Anbieter). Zulassen kann der Nutzer ein Programm mit einem Client-Token je Umgebung (`src/main/agent-api/callers-client-tokens.ts`); es gibt eine Stufe, aber keine Session dahinter. Zugriffe hängen am Token, nicht an der Session (`holderOf`).

Eine fremde Session sagt selbst, wer sie ist. Minimap gleicht Ordner und Kennung nur ab; die Stufe ist ein Gurt, keine Grenze (E84).

## Abnahmekriterien

- [ ] Eine Operation meldet die rufende Session an und nennt Anbieter, Kennung des Gesprächs und Ordner. Nur ein Aufrufer mit gültiger Zulassung für dieses Projekt kann sie rufen; ohne Zulassung bleibt die Session sichtbar und nur lesbar.
  - Prüfung: critical · Test über MCP und CLI mit und ohne Zulassung und mit einer für ein anderes Projekt · manual
- [ ] Die Anmeldung wird mit dem gefundenen Eintrag derselbe Eintrag, gleich was zuerst kam. Widerspricht die Angabe dem Ordner oder der Liste des Anbieters, wird sie mit einem geschlossenen Grund abgewiesen und ändert keinen Eintrag.
  - Prüfung: critical · Test in beiden Reihenfolgen; Test mit der Kennung eines eigenen Chats und einer fremden Umgebung · manual
- [ ] Niemand kann über die Anmeldung Schreiber eines Chats, Kind, Agent oder `owner` werden. Eine angemeldete Session beginnt mit Lesen (`see`); mehr erteilt nur der Nutzer, und das gilt für das Programm in diesem Projekt.
  - Prüfung: critical · Test je Operation mit Wirkung `write` direkt nach der Anmeldung · manual
- [ ] Endet die Verbindung, bleibt der Eintrag und gilt als gefunden. Widerruft der Nutzer die Zulassung, enden alle Anmeldungen des Programms sofort.
  - Prüfung: critical · Test mit Abbruch, Neustart des Kerns und Widerruf · manual
- [ ] Minimap ändert keine Datei des fremden Programms (ADR 0028). Den Eintrag für den MCP-Server schreibt es wie heute nur auf Klick.
  - Prüfung: critical · Test: Dateien vorher und nachher gleich · manual
- [ ] Die Einstellungen nennen die Gruppe „Fremde Programme“, die Liste zeigt „fremd“ und „angemeldet“ als Wort, in Deutsch und Englisch.
  - Prüfung: review · Komponententest; Live-Prüfung mit einem echten fremden Programm · manual

## Comments

- 2026-12-28: Vom Architekten zu bestätigen: Die Stufe gilt je Programm und Projekt wie heute, nicht je Session. Eine Stufe je Session bräuchte einen neuen Halter am Tor.
