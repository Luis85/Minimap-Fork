# 349: Das Backlog sagt „Team arbeitet“ statt „Chat arbeitet“

**What to build:** Arbeitet im Backlog ein Chat an einer Arbeit oder einem Feature, steht dort „Team is working“, auf Deutsch „Team arbeitet“.

**Type:** task

**Status:** ready-for-agent

Meldung: FB-133 · Verwandt: 315 (Zeile im Backlog), 323 (Wörter im Backlog), 325 (Ansicht „Features“)

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Anlass

Befund aus der Abnahme des Backlogs. Der Nutzer am 28.12.2026: „Im Beacklog der Satz „Chat is working“ sollte in „Team is working“ umbenannt werden. Ansonsten passt das Backlog erstmal“

**Nutzen:** Die Zeile sagt, dass an der Arbeit etwas geschieht, statt ein technisches Wort zu nennen.

## Befund

**Belegt** (nur gelesen): Der Text steht je Sprache an einer Stelle, `row.chat` in `src/shared/i18n/de/remote-pulls.ts` und `en/remote-pulls.ts`. Ihn nutzen die Zeilen in „Arbeit“ (`pull-note.ts`) und „Features“ (`feature-note.ts`).

## Abnahmekriterien

- [ ] In „Arbeit“ und „Features“ steht „Team is working“, auf Deutsch „Team arbeitet“. „Chat is working“ kommt im Backlog nicht mehr vor.
  - Prüfung: standard · Komponententest in beiden Sprachen · Nutzer
- [x] „Autopilot arbeitet“ und „Wartet auf Autopilot“ bleiben, ebenso „Chat öffnen“ und „Chat beginnen“ im Menü.
  - Prüfung: standard · vorhandene Tests

## Comments

- 28.12.2026, Feedback: Annahme: Nur dieser Satz ändert sich; er gilt auch, wenn genau ein Chat arbeitet.
- 28.12.2026, Projektleitung: Freigegeben. Geht mit #372 nur mit, wenn dort ohnehin noch ein Push nötig ist, sonst direkt nach dem Merge.
- 28.12.2026, Umsetzung: Gebaut in beiden Sprachen, Tests zu „Arbeit“ und „Features“ auf Deutsch angepasst und grün. Geht mit dem Push zu 350.
- 28.12.2026, Projektleitung: Geht jetzt doch in #372 mit, zusammen mit 354 und 355.
- 28.12.2026, Umsetzung: Mit 354 und 355 gepusht. Das erste Kriterium bleibt offen: Die Tests lesen den deutschen Text, der englische steht nur im Katalog.
