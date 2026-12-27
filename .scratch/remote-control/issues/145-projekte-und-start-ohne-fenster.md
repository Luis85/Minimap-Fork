# 145: Projekte und Chatstart im Server ohne Fenster

**What to build:** Mit `serve` geöffnete Projekte erscheinen am Handy, und dort lässt sich ein nativer Chat starten und führen, ohne dass ein Fenster offen ist. Zu sehen sind nur die beim Start gewählten Projekte.

**Type:** task

**Blocked by:** 85

**Status:** ready-for-agent

Plan: [Remote Control per CLI](../specs/cli-server.md) · Einschätzung in [umsetzung.md](../koordination/umsetzung.md), „Kann `serve` das heutige Remote Control tragen?“

**Anforderungen:** A1, A3, A4

Die Stellen, die heute Fenster fragen: `visible-sessions.ts` (offene Projekte), `session-start.ts` und `agent-branches.ts` (Fensterverbindung, nur für einen neuen Worktree gebraucht), `pull-requests/events.ts` und `inbox/http.ts` (Ereignisse). Terminal-Sessions bleiben ohne Fenster nur lesbar.

## Entschieden

Der Nutzer hat den kurzen Weg am 27.12.2026 gewählt (über die Projektleitung) und nimmt damit an: Rechte gelten je Gerät für alle am Server freigegebenen Projekte zusammen; ein richtiger Code genügt zum Koppeln, wie heute; Terminals sind nur lesbar; das Handy wird am Server einmal neu gekoppelt. Rechte je Projekt kommen mit 86 bis 89.

Proben nur mit eigenem Profil und eigenem Port. Lässt sich ein kritisches Kriterium nicht halten: anhalten und die Projektleitung fragen.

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
- 27.12.2026, Umsetzung: Gebaut, noch nicht gepusht, CI steht aus. `served.ts` begrenzt die Quellen auf die Auswahl, `start-owner.ts` gibt einem Start ohne Fenster den Kern als Besitzer. Tests: `served.test.ts` (nur die Auswahl in Listen, Projekten und Suche; fremde Sessions und Projekte auch mit bekannter Kennung nicht; Fenster am selben Kern zählt nicht; Chatstart im Projektordner und im neuen Worktree; Terminal nur lesbar), `start-owner.test.ts`.
- **Abweichung:** Die Inbox kommt am Server nicht an, weil 146 sie dort sperrt; live kommen die Pull Requests. **Offen:** Pfadtausch während des Laufs ist nur beim Start geprüft (`serve-start.ts`).
