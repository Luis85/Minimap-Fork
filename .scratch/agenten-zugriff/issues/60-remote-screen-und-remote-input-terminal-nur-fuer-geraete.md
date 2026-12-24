# 60: `remote.screen` und `remote.input`: Terminal nur für Geräte

**What to build:** Zwei Operationen, die nur ein Gerät rufen darf: den Bildschirm einer Terminal-Session lesen und in sie schreiben, mit erwarteter Fassung und Schreibreservierung.

**Type:** task

**Blocked by:** 49, 40, sessions/71

**Status:** needs-info — wartet auf die zweite Prüfung des Entwurfs

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 11 · Entscheidungen 92, 100, 117, 148, 149

**Anforderungen:** A8, A11, A24

Heute: `src/main/ipc/routes/remote-terminal.ts`. Ein Nachtrag zu ADR `0034-agenten-api-nach-anwendungsfaellen` nennt die zwei Einträge.

**Wartet auf:** Pull Request #358 (Remote Control ausbauen) in `main` (E143)

**Wartet auf die zweite Prüfung des Entwurfs:** erster [Bericht](../../architecture/research/einordnung/j-pruefung-http-remote-control.md), Befunde P1-1 bis P1-7. Die Kriterien dieses Tickets werden nach der Überarbeitung des Entwurfs berichtigt.

## Abnahmekriterien

- [ ] `defineOperation` bekommt ein Merkmal „nur diese Arten von Aufrufern“; `catalog.list` zeigt beide Operationen nur einem Gerät, MCP bietet sie nicht als Werkzeug an, und jede andere Art wird abgewiesen.
  - Prüfung: critical · Test je Art von Aufrufer; `tools/list` unverändert · manual
- [ ] `remote.input` nimmt Taste, Text oder Auftrag, je mit der Fassung des zuletzt gelesenen Bildschirms; stimmen Bildschirm, Besitzer oder Reservierung nicht mehr, schreibt der Kern nichts.
  - Prüfung: critical · Test mit veralteter Fassung und mit einem zweiten Schreiber · manual
- [ ] Ein Auftrag in eine freie Terminal-Session geht mit der Kopplung, Tasten und Text nur mit „Zusatzrechte“ (E148). Ein Auftrag, der mit `!`, `/` oder `#` beginnt oder Steuerzeichen enthält, wird abgewiesen.
  - Prüfung: critical · Test mit und ohne Recht; Test der Eingabeprüfung · manual
- [ ] Beide gelten nur, wenn die Richtlinie des Anbieters die Session für Ordner und Modell erlaubt; ohne Fenster antworten sie `no-window`.
  - Prüfung: standard · Test je Fall · manual
- [ ] Das Fenster nutzt weiter seinen privaten Vertrag für das Terminal; an einer Terminal-Session ist nichts eingeschränkt.
  - Prüfung: review · Der Diff ändert keinen Eintrag `terminal.*` des Fenstervertrags · manual

## Comments
