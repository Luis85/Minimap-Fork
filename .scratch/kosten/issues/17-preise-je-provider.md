# 17: Eigene Preise je Provider

**What to build:** Ein eigener Preis im Dialog „Preise konfigurieren“ gilt heute für alle Provider. Man soll ihn für einen Provider (Anthropic, Bedrock, Vertex, …) oder für alle festlegen können.

**Type:** task

**Blocked by:** 03, 08

**Status:** needs-triage

## Abnahmekriterien

- [ ] Ändert man im Dialog einen Wert eines eingebauten Modells, gilt er nur für den Provider der Zeile; Bedrock- und Vertex-Sessions zeigen weiter „Preis unbekannt“, bis ein Preis für sie eingetragen ist.
- [ ] Modelle ohne Preis stehen je Provider im Dialog, wie sie in den Kosten vorkommen.
- [ ] `prices.json` bleibt abwärtskompatibel: Einträge ohne `provider` gelten wie bisher für alle.
- [ ] README und das Format der Preisdatei beschreiben die Regel; Komponententests auf Deutsch und Englisch.

## Comments

- 2026-12-19: Aus dem Ticket-Review von kosten/03 und kosten/08. Bisher ist in Transkripten nur `anthropic` beobachtet.
