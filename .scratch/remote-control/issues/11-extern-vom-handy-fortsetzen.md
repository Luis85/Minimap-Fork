---
stage: build
---

# 11: Vom Handy in neuem Chat fortsetzen

**What to build:** Aus der Leseansicht auf dem Handy beginnt ein nativer Chat mit Teilen der externen Session.

**Type:** task

**Blocked by:** 07, 09, 10

**Status:** ready-for-agent

Plan: [Ausbau](../specs/ausbau.md) · Entscheidungen 2, 3, 4

**Anforderungen:** A3, A4

## Hinweise zum Bau

- Zusammenstellung aus 07, Startweg aus 10.

## Abnahmekriterien

- [ ] „In neuem Chat fortsetzen“ öffnet das Startformular mit den Teilen der Session; danach steht man im neuen Chat.
  - Prüfung: standard · Test und Klickablauf bei 390 px · studio
- [ ] Läuft die Vorlage, ist ein neuer Worktree vorgewählt; sie selbst bleibt unberührt.
  - Prüfung: critical · Test: kein Aufruf an die Vorlage · manual
- [ ] Ohne das Recht „Sessions starten“ und bei geschlossenem Projekt fehlt der Knopf, und der Rechner lehnt ab.
  - Prüfung: critical · Test der Route · manual

## Comments

- Gebaut in Welle 5 (4643686ce, 7057015a0, 51b39f68e, f8bf9f8b9), Prüfung am Ende. Von Hand offen: ein echter Start aus einer externen Session in der App.
