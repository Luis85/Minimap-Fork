---
stage: build
---

# 07: Am Rechner in neuem Chat fortsetzen

**What to build:** Aus einer Session, die man nur liest, beginnt ein getrennter nativer Chat mit ausgewählten Teilen ihres Verlaufs.

**Type:** task

**Blocked by:** 04

**Status:** ready-for-agent

Plan: [Ausbau](../specs/ausbau.md) · Entscheidungen 2, 8

**Anforderungen:** A3, A4

## Hinweise zum Bau

- Entwurf: `prototype/leseansicht/FortsetzenDialog.vue`. Bau die Zusammenstellung im Hauptprozess so, dass 11 sie vom Handy nutzt.
- Verlauf aus `list.sessionHistory`, dann `claimFolder` und `openLinked` (`src/main/sessions/native-sessions.ts`). `createHandoffs.send` verlangt eine native Quelle und passt nicht.

## Abnahmekriterien

- [ ] Der Dialog bietet Teile der Session, Auftrag, Ordner, Modell und Berechtigungen; der Chat öffnet sich neben der Leseansicht.
  - Prüfung: standard · Komponententest und E2E-Ablauf · studio
- [ ] Läuft die Vorlage, ist ein neuer Worktree vorgewählt.
  - Prüfung: standard · Komponententest · studio
- [ ] In die Vorlage wird nichts geschrieben, sie wird weder beendet noch fortgesetzt.
  - Prüfung: critical · Test: kein Aufruf an die Vorlage · manual
- [ ] Scheitert der Start, bleiben Auftrag und Auswahl stehen, mit dem Grund als Wort.
  - Prüfung: standard · Test mit belegtem Ordner und fehlender Anmeldung · manual

## Comments

- Gebaut in Welle 2 (98947a4d6, 7fcdc90bf, 92b0e5644), Prüfung am Ende. Die Journey `in-neuem-chat-fortsetzen` läuft erstmals in der CI.
