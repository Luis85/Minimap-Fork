# 151: Endet die Freigabe am Server, gilt eine offene Rückfrage als abgelehnt

**What to build:** Schließt jemand das Terminal des Servers, während ein Agent auf eine Erlaubnis wartet, lehnt Minimap sie ab. Der Lauf geht damit zu Ende, der Server endet, und ein neuer Start klappt sofort.

**Type:** bug

**Status:** ready-for-agent

Verwandt: 146 (Server startet), 147 (Server freigeben und durchspielen), 149 (Update wartet auf Ruhe)

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Was passiert

Beim Durchspielen am 27.12.2026 gefunden: Das Terminal wurde geschlossen, ohne Strg+C, während eine Rückfrage offen war. Die Freigabe endete sofort, der Kern lief weiter, längstens bis zur Frist des Auftrags (30 Minuten). Niemand konnte die Rückfrage mehr beantworten, und `serve --remote` endete so lange mit `core-running`.

## Abnahmekriterien

- [ ] Endet die Freigabe am Server, werden offene Freigaben und Fragen aller Chats abgelehnt, nie erlaubt. Der Befehl läuft nicht.
  - Prüfung: critical · Unit-Test je Art der Rückfrage
- [ ] Fragt der Agent im selben Lauf noch einmal, gilt dasselbe.
  - Prüfung: critical · Unit-Test
- [ ] Danach endet der Server mit dem Lauf von selbst, und ein neuer Start geht ohne Warten.
  - Prüfung: standard · Durchspielen mit dem gebauten Programm
- [ ] Beim nächsten Verbinden steht am Chat, warum abgelehnt wurde.
  - Prüfung: standard · Komponententest
- [ ] Die App ist nicht betroffen: Schaltet man dort die Freigabe aus, bleibt die Rückfrage am Rechner offen.
  - Prüfung: critical · Unit-Test

## Comments

- 27.12.2026, Projektleitung: freigegeben. Bauen nach der ersten Probe des Nutzers, im selben Push wie das, was dabei auffällt.
