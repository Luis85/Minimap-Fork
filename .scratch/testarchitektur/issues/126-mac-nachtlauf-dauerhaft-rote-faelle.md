# 126: Dauerhaft rote Fälle unter macOS klären

**What to build:** Der Nachtlauf unter macOS ist wieder aussagekräftig: Jeder heute dauerhaft rote Fall ist erklärt und behoben.

**Type:** bug

**Status:** needs-triage

## Befund

- `eigenschaften/kern-ohne-fenster.e2e.mjs:252`, „Kein einzelnes Signal und kein Beenden von anderer Seite beendet sie“ (GitHub #420): Die zweite Ablehnung bleibt 30 s aus. Auch in der Wiederholung rot, Lauf 53211941754, Versuch 2, Job 164800178900.
- `eigenschaften/sessions-ohne-fenster.e2e.mjs:141`, „Fehlt Claude Code, endet der Kern mit dem Terminal“ (GitHub #422). Nachtlauf 53228305525 auf `cf634144f8`.
- Rauchtest im Browser: acht Fälle (GitHub #316), auf `main` rot seit 31. Dezember 2026.

Alle drei gab es vor dem Hauptprojekt #472. #472 hat `src/main/quit` geändert; ob #420 und #422 seitdem häufiger rot sind, ist nicht gemessen.

## Abnahmekriterien

- [ ] #420 und #422 sind auf `06991be7c1` und `b12968a31a` gemessen, abwechselnd auf demselben Rechner, je 20 Durchgänge; das Ergebnis steht hier.
  - Prüfung: standard · CI-Lauf · manual
- [ ] Je Fall ist die Ursache benannt, mit einem Test, der sie zeigt: Fehler der App oder des Tests.
  - Prüfung: critical · Test vor der Behebung rot
- [ ] Ein Beenden von außen beendet unter macOS keine laufende Arbeit.
  - Prüfung: critical · E2E unter macOS, 20-mal grün
- [ ] Der Rauchtest im Browser ist unter macOS grün, ohne dass ein Fall übersprungen wird.
  - Prüfung: standard · CI-Lauf

## Comments

- 2027-01-02, angelegt von der Inbox der Factories. Vor den ersten Mac-Nutzertests klären.
