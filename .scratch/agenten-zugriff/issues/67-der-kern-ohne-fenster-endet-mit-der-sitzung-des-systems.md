# 67: Der Kern ohne Fenster endet mit der Sitzung des Systems

**What to build:** Meldet sich der Nutzer unter Windows oder Linux ab oder fährt der Rechner herunter, endet der Kern aus `minimap serve` ohne Fenster auch bei laufender oder ungespeicherter Arbeit. Er hält das System nicht auf und baut ab, soweit ihm Zeit bleibt.

**Type:** task

**Blocked by:** 33

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 2 · Entscheidungen 256, 263, 284

**Anforderungen:** A25

Meilenstein M3; das Ticket hält M2 nicht auf. macOS steht in [64](64-hinweis-wenn-der-kern-das-abmelden-am-mac-aufhaelt.md), weil dort ein Hinweis dazugehört (E274).

Stand `pr-369/agenten-zugriff-33`, aus dem Code gelesen, nicht erprobt:

- **Windows:** `query-session-end` und `session-end` meldet Electron nur an Fenstern (`src/main/adapters/electron/app-shell.ts`). Ohne Fenster erfährt der Kern nichts, das System beendet ihn hart, und die Datei der Tür bleibt liegen. Liegt ein Fenster im Tray, hält der Kern `query-session-end` ohne ein Wort an, sobald etwas offen ist (`src/main/app/quit-flow.ts`).
- **Linux:** SIGTERM ist eine Bitte, bei SIGHUP endet der Kern, sobald ihn nichts mehr hält (`src/main/app/serve-core.ts`). Mit laufender Arbeit wartet er also, bis das System ihn hart beendet.

Woran der Kern das Ende der Sitzung erkennt:

| System | Zeichen | Was der Kern tut |
| --- | --- | --- |
| Windows | `session-end` an einem Fenster, das nie erscheint und nur dafür da ist | sofort die Schritte des Beendens |
| Linux, Herunterfahren und Neustart | `shutdown` von Electrons `powerMonitor` (Linux und macOS; der Kern nutzt es nur unter Linux) | sofort die Schritte des Beendens |
| Linux, Abmelden von der grafischen Oberfläche | Verliert der Prozess seine Anzeige, endet er; das ist zu messen | nichts Eigenes, solange die Messung es bestätigt |
| Linux, Ende einer SSH- oder Textsitzung | die Eingabe der CLI endet, SIGHUP | gilt als geschlossenes Terminal (E256, E263): Laufende Arbeit hält ihn |

Ein einzelnes SIGTERM bleibt eine Bitte: Der Kern kann `kill` nicht vom Dienstverwalter des Systems unterscheiden.

## Abnahmekriterien

- [ ] Windows: Beendet das System die Sitzung, während der Kern ohne Fenster läuft, laufen sofort und ohne Rückfrage die Schritte des Beendens, auch mit laufender Session und mit ungespeicherter Änderung in einem Fenster im Tray. Reicht die Zeit, ist die Datei der Tür danach weg.
  - Prüfung: critical · Test des Ablaufs mit `session-end` aus dem Fake der Hülle, je Art von Arbeit; von Hand unter Windows: abmelden und herunterfahren mit laufender Session · manual
- [ ] Windows: Ist kein Fenster offen, hält der Kern `query-session-end` nie an, auch nicht mit laufender Arbeit. Mit offenem Fenster fragt die App wie bisher.
  - Prüfung: critical · Test je Fall: ohne Fenster, nur im Tray, offenes Fenster · manual
- [ ] Das Fenster, das nur dem Zeichen dient, entsteht nur im Kern aus `minimap serve` und nur unter Windows. Es erscheint nirgends, lädt keine Seite, hält den Kern nicht, zählt für `minimap stop`, Strg+C, `core.status` und das Beenden nach dem letzten Fenster nicht als Fenster und lässt die Operationen der Ansicht weiter `no-window` antworten.
  - Prüfung: critical · Test je genanntem Weg; Lauf am gebauten Paket unter Windows · manual
- [ ] Linux: Meldet das System das Herunterfahren oder den Neustart, laufen sofort die Schritte des Beendens, auch mit laufender Arbeit. Gibt es den Dienst nicht, der es meldet (logind), startet der Kern trotzdem und bleibt bei seinem Verhalten auf SIGTERM.
  - Prüfung: critical · Test des Ablaufs mit dem Ereignis aus dem Fake der Hülle; Start ohne System-Bus; von Hand unter Linux: herunterfahren mit laufender Session · manual
- [ ] Linux: Nach dem Abmelden von der grafischen Oberfläche läuft kein Prozess des Kerns mehr, auch mit laufender Session. Die Messung steht unter `## Comments`. Bleibt der Kern dabei übrig, beendet er sich, sobald seine grafische Sitzung bei logind endet (Zustand `closing`).
  - Prüfung: critical · Messung von Hand unter X11 und Wayland; Test des Zusatzes, falls er nötig ist · manual
- [ ] Ein einzelnes SIGTERM, SIGHUP und das geschlossene Terminal wirken wie in 33: Laufende Arbeit hält den Kern.
  - Prüfung: critical · Bestehende Tests zu `serve-core` laufen unverändert · manual
- [ ] Beendet das System den Kern hart, ist der nächste Start sauber: Er schreibt die liegen gebliebene Datei der Tür neu, und nichts wird von selbst fortgesetzt.
  - Prüfung: critical · E2E: Kern mit laufender Session hart beenden, neu starten · manual
- [ ] ADR `0059-kern-ohne-fenster-mit-lokaler-tuer` nennt je System, woran der Kern das Ende der Sitzung erkennt, was er dann tut und wo ihn das System hart beendet (E284).
  - Prüfung: review · Nachtrag im Diff · manual

## Comments

- 2026-12-25: Angelegt nach der Prüfung von E284 (`abmelden-beendet-kern`). Das Verhalten beim Ende der Sitzung stand als Kriterium in 64, einem Ticket für macOS mit `needs-triage`, und war so nicht baubar. Folgerungen des Autors, nicht eigens gefragt: Das Ende einer SSH- oder Textsitzung zählt als geschlossenes Terminal, und ein einzelnes SIGTERM bleibt eine Bitte.
