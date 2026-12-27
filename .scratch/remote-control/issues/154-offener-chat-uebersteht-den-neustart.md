---
stage: verify
---

# 154: Ein am Handy offener Chat bleibt offen, wenn die App am Rechner neu startet

**What to build:** Startet die App am Rechner neu, etwa nach einem Update, bleibt der am Handy offene Chat stehen und geht weiter, sobald der Rechner ihn wieder kennt. „Diese Session ist nicht mehr verfügbar“ erscheint nur, wenn es ihn wirklich nicht mehr gibt.

**Type:** bug

**Status:** ready-for-agent

Verwandt: 121 (App bei Ruhe aktualisieren), 131 (weiter, wo du warst), 238

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Was passiert

In #384 auf `10871347f4` war E2E 3/3 rot (Lauf 52150570023, `verknuepfung-oeffnen-und-loesen.e2e.mjs`), einzeln wiederholt grün. Das Bild des Fehlers zeigt die Liste der Chats mit „Diese Session ist nicht mehr verfügbar.“ Der Chat, der offen war, steht in derselben Liste mit „frei“. Der Test wartet danach 30 Sekunden vergeblich auf das Eingabefeld.

Das ist kein reiner Testfehler: Jedes Update startet die App neu, während am Handy ein Chat offen sein kann.

## Ursache

**Belegt** (Code gelesen): `use-session.ts` ruft bei der ersten Antwort 404 sofort `gone()` auf und verlässt den Chat. `reply` in `scope.ts` gibt 404 für alles, was der Rechner gerade nicht findet. Dass er noch startet, kann er damit nicht sagen. Die Handyseite macht das schon auf `a915f23496` so, der Fehler kommt also nicht erst mit #369.

**Vermutet:** Kurz nach dem Start antwortet der Server schon, während Chats oder Projekt noch nicht geladen sind.

## Abnahmekriterien

- [x] Fragt das Handy nach einem offenen Chat, bevor der Rechner nach dem Start alles geladen hat, bleibt der Chat mit seinem letzten Stand offen und wird danach ohne Zutun aktuell. Der Entwurf im Eingabefeld bleibt.
  - Prüfung: critical · Test, der die Lücke nach dem Start nachstellt; ohne die Änderung rot
- [x] Ist der Chat wirklich fort, etwa am Rechner entfernt, verlässt ihn das Handy wie heute mit dem Hinweis, spätestens wenige Sekunden nachdem der Rechner fertig geladen hat.
  - Prüfung: standard · Komponententest
- [x] Ein Gerät ohne Zugriff erfährt nicht, ob es den Chat gibt; die Antwort „noch nicht bereit“ hängt nur am Start, nicht am Chat.
  - Prüfung: critical · Unit-Test
- [ ] Der E2E-Fall wartet nicht länger und bekommt keine Wiederholung; er ist durch die Behebung stabil.
  - Prüfung: standard · mehrere Läufe hintereinander

## Comments

- 27.12.2026, Projektleitung: Bitte vor 296 Teil 1 und in #384, der Umstieg der App wartet auf einen grünen Stand. Gehört die Ursache ganz in Code aus #369, trotzdem hier beheben und in `umsetzung.md` nennen. Offen: ob Ticket, Bericht und Agent am Handy (`navigation.lost`) dieselbe Lücke haben; bitte mit ansehen, größere Funde als eigenes Ticket.
- 27.12.2026, Projektleitung: Heiße Spur, nicht nachgestellt: `read` in `device-sessions/directory.ts` liest die Liste nur neu, wenn die Kennung schon bekannt ist (`if (view || !targetOf(id)) return …`). Direkt nach dem Start kennt der Rechner noch keine. Kommt das Lesen des offenen Chats vor der ersten Liste an, wäre die Antwort 404.
- 27.12.2026, Umsetzung: Gepusht nach #384 als `a1c8d6292c`, Lauf 52153617639 im ersten Anlauf grün, E2E ohne Wiederholung (109, 129, 89 Fälle). Ursache: `collect()` in `visible-sessions.ts` (aus #369) übersah ein Projekt, das während des Lesens aufging; dazu fehlte vor der ersten Liste jede Kennung. Tests: `closed-projects.test.ts`, `phone-ids.test.ts`, `PhoneApp.test.ts`; ohne die Änderung rot. Offen: Stabilität über mehrere Läufe, bisher einer.
