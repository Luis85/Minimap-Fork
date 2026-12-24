---
stage: build
---

# 05: Werkzeuge im Verlauf aufklappen

**What to build:** Eine Werkzeugzeile lässt sich aufklappen und nennt je Aufruf die Datei oder den Befehl.

**Type:** task

**Blocked by:** 04

**Status:** ready-for-agent

Plan: [Ausbau](../specs/ausbau.md) · Entscheidungen 10

**Anforderungen:** A4

## Hinweise zum Bau

- Entwurf: `prototype/leseansicht/Werkzeuge.vue`.
- `toolEntry` in `src/main/adapters/claude-data/history.ts` sieht die Eingabe schon. Neues optionales Feld in `src/shared/session.ts` und `src/shared/contract/session-history.ts`; erst `maskText`, dann kürzen.

## Abnahmekriterien

- [ ] Aufgeklappt steht je Aufruf Name und Ziel in der Reihenfolge der Aufrufe; ohne bekanntes Ziel steht nur der Name.
  - Prüfung: standard · Komponententest und Test des Lesers · studio
- [ ] Bekannte Formen von Geheimnissen sind im Ziel maskiert, bevor es gekürzt wird.
  - Prüfung: critical · Test mit Schlüssel an der Kürzungsgrenze · manual
- [ ] Alte Verläufe und Anbieter ohne Ziel bleiben lesbar.
  - Prüfung: standard · Test ohne das Feld · manual

## Comments

- Gebaut in Welle 2 (0fc689397, f4bee5778, aa2f9efb2), Prüfung am Ende.
