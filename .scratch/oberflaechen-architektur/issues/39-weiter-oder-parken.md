# 39: Entscheidung nach Stufe 3: weiter oder parken

**What to build:** Nach dem kleinsten Inkrement (Stufen 0 bis 3) entscheidet der Nutzer an den gemessenen Werten, ob der Umbau mit den Stufen 4 bis 7 weitergeht.

**Type:** review

**Blocked by:** 31, 32, 33, 37, 38

**Status:** ready-for-human

Plan: [App-Rahmen als reine Hülle](../specs/app-rahmen-als-huelle.md) · Stufe 3 · Entscheidungen 21, 41, 48

**Anforderungen:** A14

Dieses Ticket blockiert jedes Ticket der Stufen 4 bis 7.

## Abnahmekriterien

- [ ] Der Kommentar nennt die gemessenen Werte gegen die Tabelle „Ziel“ des Plans: Dateien von Rahmen und Host-API im Commit der Probe, Länge der Erlaubnisliste, Länge der Liste der Importeure der Rahmen-Stores, Budget des Einstiegs, Zeit bis zum Erscheinen einer geladenen Ansicht (Grenze 100 ms, Entscheidung 86).
  - Prüfung: review · Werte mit Datum und Befehl · manual
- [ ] Der Kommentar sagt, ob die Hypothese nach ihren eigenen Worten widerlegt ist (Befund aus Ticket 12, Tests aus 33 und 38).
  - Prüfung: review · Urteil mit Beleg · manual
- [ ] Der Nutzer entscheidet „weiter“ oder „parken“; die Entscheidung steht nummeriert im Plan, und bei „parken“ sind die Tickets der Stufen 4 bis 7 zurückgestellt.
  - Prüfung: critical · Der Nutzer trägt die Entscheidung ein oder bestätigt sie im Kommentar · manual

## Comments

- 2026-12-24, geschnitten mit `slice-tickets` aus dem Plan „App-Rahmen als reine Hülle“.
- 2026-12-25, Messwert zu Entscheidung 86 nachgetragen (Ticket 13).
