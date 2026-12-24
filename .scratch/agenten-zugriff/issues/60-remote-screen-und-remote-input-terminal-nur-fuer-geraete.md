# 60: `remote.screen` und `remote.input`: Terminal nur für Geräte

**What to build:** Zwei Operationen, die nur ein Gerät rufen darf: den Bildschirm einer Terminal-Session lesen und in sie schreiben, mit erwarteter Fassung und Schreibreservierung.

**Type:** task

**Blocked by:** 49, 40, sessions/71

**Status:** needs-info — wartet auf die zweite Prüfung des Entwurfs

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 11 · Entscheidungen 92, 100, 117, 148, 149, 167, 168

**Anforderungen:** A8, A11, A24

Heute: `src/main/ipc/routes/remote-terminal.ts`, in #358 `src/main/remote-control/terminal.ts`. Ein Nachtrag zu ADR `0034-agenten-api-nach-anwendungsfaellen` nennt die zwei Einträge. Der Kern erkennt heute nur die Eingabe von Claude Code (`src/shared/rename/prompt-screen.ts`). Vorschlag des Entwurfs, vom Nutzer nicht eigens entschieden: die Erkennung als Daten je Anbieter in Kriterium 4. Stand je Befund der ersten Prüfung: [Erhebung](../../architecture/research/einordnung/f-http.md), Teil 18.

**Wartet auf:** Pull Request #358 (Remote Control ausbauen) in `main` (E143)

**Wartet auf die zweite Prüfung des Entwurfs:** erster [Bericht](../../architecture/research/einordnung/j-pruefung-http-remote-control.md), Befunde P1-1 bis P1-7. Die Kriterien folgen dem überarbeiteten Entwurf; gebaut wird erst nach der zweiten Prüfung.

## Abnahmekriterien

- [ ] `defineOperation` bekommt ein Merkmal „nur diese Arten von Aufrufern“. `catalog.list` zeigt beide Operationen nur `owner`, MCP bietet sie nicht als Werkzeug an, und jede andere Art als `device` wird beim Aufruf abgewiesen.
  - Prüfung: critical · Test je Art von Aufrufer; `tools/list` unverändert · manual
- [ ] `remote.input` nimmt Taste, Text oder Auftrag, je mit der Fassung des zuletzt gelesenen Bildschirms; stimmen Bildschirm, Besitzer oder Reservierung nicht mehr, schreibt der Kern nichts und antwortet mit einem geschlossenen Grund. Strg+C gilt dem Lauf: Es geht durch, solange im selben Terminal derselbe Lauf arbeitet.
  - Prüfung: critical · Test mit veralteter Fassung; Test: Strg+C nach weitergelaufenem Bildschirm · manual
- [ ] Ein Auftrag in eine freie Terminal-Session geht mit der Kopplung (E148, E167); Tasten, auch Strg+C, und Text gehen nur mit „Zusatzrechte“ (E168). Ein Auftrag, der mit `!`, `/` oder `#` beginnt oder Steuerzeichen enthält, wird abgewiesen.
  - Prüfung: critical · Test: jede der drei Arten direkt mit und ohne ihr Recht; Test der Eingabeprüfung · manual
- [ ] Einen Auftrag schreibt der Kern nur in eine freie Session, deren leere Eingabe er am Bildschirm erkennt; sonst antwortet er mit einem geschlossenen Grund und schreibt nichts. Woran er die Eingabe eines Anbieters erkennt, steht als Daten je Anbieter, nicht im Handler.
  - Prüfung: standard · Test mit einem Bildschirm ohne erkennbare Eingabe; Test je Anbieter mit Daten · manual
- [ ] Vor jedem Schreiben nimmt `remote.input` die Schreibreservierung des Registers; hält sie ein anderer automatischer Schreiber, antwortet es `session-busy`. Ein Gerät zählt dabei wie der Besitzer (E168).
  - Prüfung: critical · Test mit einem zweiten Schreiber · manual
- [ ] Beide gelten nur, wenn die Richtlinie des Anbieters die Session für Ordner und Modell erlaubt; ohne Fenster antworten sie `no-window`.
  - Prüfung: standard · Test je Fall · manual
- [ ] Das Fenster nutzt weiter seinen privaten Vertrag für das Terminal; an einer Terminal-Session ist nichts eingeschränkt.
  - Prüfung: review · Der Diff ändert keinen Eintrag `terminal.*` des Fenstervertrags · manual

## Comments
