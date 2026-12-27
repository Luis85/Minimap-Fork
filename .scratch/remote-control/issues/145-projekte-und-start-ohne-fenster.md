# 145: Projekte und Chatstart im Server ohne Fenster

**What to build:** Mit `serve` geöffnete Projekte erscheinen am Handy, und dort lässt sich ein nativer Chat starten und führen, ohne dass ein Fenster offen ist. Zu sehen sind nur die beim Start gewählten Projekte.

**Type:** task

**Blocked by:** 85

**Status:** needs-info

Plan: [Remote Control per CLI](../specs/cli-server.md) · Einschätzung in [umsetzung.md](../koordination/umsetzung.md), „Kann `serve` das heutige Remote Control tragen?“

**Anforderungen:** A1, A3, A4

Die Stellen, die heute Fenster fragen: `visible-sessions.ts` (offene Projekte), `session-start.ts` und `agent-branches.ts` (Fensterverbindung, nur für einen neuen Worktree gebraucht), `pull-requests/events.ts` und `inbox/http.ts` (Ereignisse). Terminal-Sessions bleiben ohne Fenster nur lesbar.

## Offen für den Nutzer

Der kurze Weg weicht von ADR 0063 ab. Gebaut wird erst, wenn der Nutzer beides annimmt:

1. Rechte gelten im Server zunächst je Gerät für alle gewählten Projekte zusammen, nicht je Projekt.
2. Ein richtiger Einmalcode genügt zum Lesen und für Aufträge, ohne Bestätigung der Kennung am Rechner.

Lehnt er eines ab, entfällt dieses Ticket, und es bleibt der Weg über das Tor (86 bis 89). Nimmt er an, sind ADR 0063 und A2/A4 im Plan vorher zu ergänzen.

## Abnahmekriterien

- [ ] Die Seite zeigt nur die gewählten Projekte. Laufende Sessions und zuletzt geöffnete Projekte außerhalb der Auswahl sind weder in Listen noch in der Suche, in Ereignissen oder mit bekannter Kennung zu erreichen, und das Handy kann keine weiteren Projekte öffnen.
  - Prüfung: critical · Negativfälle aus 84 gegen jeden Weg der Handyseite; Pfadtausch, Alias und fremder Worktree erweitern die Auswahl nicht · manual
- [ ] Ein nativer Chat startet ohne Fenster im Projektordner und in einem neuen Worktree, nimmt Nachrichten an und lässt sich anhalten.
  - Prüfung: standard · Rechnertests ohne Fensterverbindung · manual
- [ ] Änderungen an Pull Requests und Inbox eines gewählten Projekts kommen ohne Fenster live am Handy an.
  - Prüfung: standard · Rechnertests mit Ereignisstrom · manual
- [ ] Eine Terminal-Session ist lesbar; das Handy bietet dort kein Schreiben an, und der Rechner weist es ab.
  - Prüfung: review · Abweisung im Test, Bild der Ansicht · manual
- [ ] In der App mit Fenster ist Remote Control unverändert.
  - Prüfung: critical · vorhandene Tests bestehen ohne geänderte Erwartung · manual

## Comments

- 27.12.2026, Umsetzung: Auf Wunsch der Projektleitung geschnitten, noch kein Code.
